import { randomUUID } from "node:crypto";
import {
  appendAuditEventInTransaction,
  type AuditEnvironment,
  type AuditSqlClient,
  type AuditSqlPool,
} from "../audit/audit-event-store.js";
import {
  assertPeripheralConfiguredForActivation,
  transitionPeripheral,
  type PeripheralConfiguration,
  type PeripheralKind,
  type PeripheralRegistration,
  type PeripheralScope,
  type PeripheralStatus,
} from "./index.js";

type PeripheralRow = {
  tenant_id: string;
  application_id: string;
  peripheral_id: string;
  peripheral_kind: PeripheralKind;
  display_name: string;
  adapter_key: string | null;
  adapter_version: string | null;
  lifecycle_status: PeripheralStatus;
  active_configuration_version: number | string | null;
  version: number | string;
};

export interface PeripheralAuditContext {
  actorId: string;
  environment: AuditEnvironment;
  correlationId: string;
}

export interface PeripheralAuthorizationScope extends PeripheralScope {
  actorId: string;
}

type PeripheralAuthorizationPermission =
  | "peripheral.register"
  | "peripheral.configure"
  | "peripheral.read"
  | "peripheral.activate"
  | "peripheral.suspend";

type PeripheralReadAuthorizationPermission = Extract<
  PeripheralAuthorizationPermission,
  "peripheral.read" | "peripheral.activate" | "peripheral.suspend"
>;

export interface RegisterPeripheralInput extends PeripheralScope, PeripheralAuditContext {
  peripheralId?: string;
  kind: PeripheralKind;
  displayName: string;
}

export interface ConfigurePeripheralInput extends PeripheralScope, PeripheralAuditContext {
  peripheralId: string;
  expectedVersion: number;
  catalogueTypeKey: string;
  catalogueSchemaVersion: number;
  configuration: PeripheralConfiguration;
}

export interface TransitionPeripheralInput extends PeripheralScope, PeripheralAuditContext {
  peripheralId: string;
  expectedVersion: number;
  nextStatus: PeripheralStatus;
  authorizationAction: "peripheral.activate" | "peripheral.suspend";
}

/**
 * PostgreSQL persistence for application-owned peripherals.
 * Every query sets transaction-local tenant/application context; every write
 * and its append-only audit event commit or roll back together.
 * Adapter I/O deliberately does not occur in this repository.
 */
export class PostgresPeripheralRepository {
  constructor(private readonly pool: AuditSqlPool) {}

  async assertReady(): Promise<void> {
    const client = await this.pool.connect();
    try {
      const result = await client.query<{
        registrations: string | null;
        configurations: string | null;
        registrations_rls: boolean;
        registrations_force_rls: boolean;
        configurations_rls: boolean;
        configurations_force_rls: boolean;
        registration_policy: boolean;
        configuration_policy: boolean;
      }>(`
        SELECT
          to_regclass('public.eper_application_peripheral')::text AS registrations,
          to_regclass('public.eper_application_peripheral_configuration')::text AS configurations,
          COALESCE(registration.relrowsecurity, false) AS registrations_rls,
          COALESCE(registration.relforcerowsecurity, false) AS registrations_force_rls,
          COALESCE(configuration.relrowsecurity, false) AS configurations_rls,
          COALESCE(configuration.relforcerowsecurity, false) AS configurations_force_rls,
          EXISTS (SELECT 1 FROM pg_policies p WHERE p.schemaname = 'public'
                   AND p.tablename = 'eper_application_peripheral'
                   AND p.policyname = 'eper_application_peripheral_scope') AS registration_policy,
          EXISTS (SELECT 1 FROM pg_policies p WHERE p.schemaname = 'public'
                   AND p.tablename = 'eper_application_peripheral_configuration'
                   AND p.policyname = 'eper_application_peripheral_configuration_scope') AS configuration_policy
        FROM (SELECT 1) seed
        LEFT JOIN pg_class registration
          ON registration.oid = to_regclass('public.eper_application_peripheral')
        LEFT JOIN pg_class configuration
          ON configuration.oid = to_regclass('public.eper_application_peripheral_configuration')
      `);
      const schema = result.rows[0];
      if (!schema?.registrations || !schema.configurations ||
          !schema.registrations_rls || !schema.registrations_force_rls ||
          !schema.configurations_rls || !schema.configurations_force_rls ||
          !schema.registration_policy || !schema.configuration_policy) {
        throw new Error("EPER_PERIPHERAL_SCHEMA_NOT_READY_WITH_TENANT_RLS");
      }
    } catch (error) {
      if (error instanceof Error && error.message === "EPER_PERIPHERAL_SCHEMA_NOT_READY_WITH_TENANT_RLS") throw error;
      throw new Error("EPER_PERIPHERAL_SCHEMA_READINESS_FAILED", { cause: error });
    } finally {
      client.release();
    }
  }

  async list(scope: PeripheralAuthorizationScope): Promise<PeripheralRegistration[]> {
    this.validateAuthorizationScope(scope);
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN READ ONLY");
      await this.setScope(client, scope);
      await this.assertAuthorized(client, scope, "peripheral.read");
      const result = await client.query<PeripheralRow>(
        `SELECT tenant_id, application_id, peripheral_id, peripheral_kind, display_name,
                adapter_key, adapter_version, lifecycle_status, active_configuration_version, version
           FROM eper_application_peripheral
          WHERE tenant_id = $1 AND application_id = $2
          ORDER BY created_at, peripheral_id`,
        [scope.tenantId, scope.applicationId],
      );
      await client.query("COMMIT");
      return result.rows.map((row) => this.mapRegistration(row));
    } catch (error) {
      await this.rollback(client);
      throw error;
    } finally {
      client.release();
    }
  }

  async get(
    scope: PeripheralAuthorizationScope,
    peripheralId: string,
    authorizationPermission: PeripheralReadAuthorizationPermission = "peripheral.read",
  ): Promise<PeripheralRegistration | null> {
    this.validateAuthorizationScope(scope);
    this.validateId(peripheralId, "peripheralId");
    const client = await this.pool.connect();
    try {
      await client.query(authorizationPermission === "peripheral.read" ? "BEGIN READ ONLY" : "BEGIN");
      await this.setScope(client, scope);
      await this.assertAuthorized(client, scope, authorizationPermission);
      const result = await client.query<PeripheralRow>(
        `SELECT tenant_id, application_id, peripheral_id, peripheral_kind, display_name,
                adapter_key, adapter_version, lifecycle_status, active_configuration_version, version
           FROM eper_application_peripheral
          WHERE tenant_id = $1 AND application_id = $2 AND peripheral_id = $3`,
        [scope.tenantId, scope.applicationId, peripheralId],
      );
      await client.query("COMMIT");
      return result.rows[0] ? this.mapRegistration(result.rows[0]) : null;
    } catch (error) {
      await this.rollback(client);
      throw error;
    } finally {
      client.release();
    }
  }

  async register(input: RegisterPeripheralInput): Promise<PeripheralRegistration> {
    this.validateMutation(input);
    if (!input.displayName.trim() || input.displayName.trim().length > 160) {
      throw new Error("EPER_PERIPHERAL_DISPLAY_NAME_INVALID");
    }
    const peripheralId = input.peripheralId ?? randomUUID();
    this.validateId(peripheralId, "peripheralId");
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");
      await this.setScope(client, input);
      await this.assertAuthorized(client, input, "peripheral.register");
      const result = await client.query<PeripheralRow>(
        `INSERT INTO eper_application_peripheral
          (tenant_id, application_id, peripheral_id, peripheral_kind, display_name,
           lifecycle_status, created_by, updated_by)
         VALUES ($1,$2,$3,$4,$5,'REGISTERED',$6,$6)
         RETURNING tenant_id, application_id, peripheral_id, peripheral_kind, display_name,
                   adapter_key, adapter_version, lifecycle_status, active_configuration_version, version`,
        [input.tenantId, input.applicationId, peripheralId, input.kind, input.displayName.trim(), input.actorId],
      );
      const row = result.rows[0];
      if (!row) throw new Error("EPER_PERIPHERAL_REGISTER_RETURNED_NO_ROW");
      await this.audit(client, input, "peripheral.register", peripheralId, { kind: input.kind });
      await client.query("COMMIT");
      return this.mapRegistration(row);
    } catch (error) {
      await this.rollback(client);
      throw error;
    } finally {
      client.release();
    }
  }

  async configure(input: ConfigurePeripheralInput): Promise<PeripheralRegistration> {
    this.validateMutation(input);
    this.validateId(input.peripheralId, "peripheralId");
    if (!Number.isSafeInteger(input.expectedVersion) || input.expectedVersion < 1) {
      throw new Error("EPER_PERIPHERAL_EXPECTED_VERSION_INVALID");
    }
    if (
      typeof input.catalogueTypeKey !== "string" ||
      !/^[a-z][a-z0-9_.-]{1,95}$/.test(input.catalogueTypeKey) ||
      !Number.isSafeInteger(input.catalogueSchemaVersion) ||
      input.catalogueSchemaVersion < 1
    ) {
      throw new Error("EPER_PERIPHERAL_CATALOGUE_SCHEMA_REFERENCE_INVALID");
    }
    const config = input.configuration;
    if (!config.adapterKey.trim() || !/^\d+\.\d+\.\d+$/.test(config.adapterVersion) ||
        !config.settings || typeof config.settings !== "object" || Array.isArray(config.settings)) {
      throw new Error("EPER_PERIPHERAL_CONFIGURATION_INVALID");
    }
    if (config.secretReference !== undefined &&
        (!config.secretReference.trim() || config.secretReference.length > 512)) {
      throw new Error("EPER_PERIPHERAL_SECRET_REFERENCE_INVALID");
    }
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");
      await this.setScope(client, input);
      await this.assertAuthorized(client, input, "peripheral.configure");
      const selected = await client.query<PeripheralRow>(
        `SELECT tenant_id, application_id, peripheral_id, peripheral_kind, display_name,
                adapter_key, adapter_version, lifecycle_status, active_configuration_version, version
           FROM eper_application_peripheral
          WHERE tenant_id = $1 AND application_id = $2 AND peripheral_id = $3
          FOR UPDATE`,
        [input.tenantId, input.applicationId, input.peripheralId],
      );
      const current = selected.rows[0];
      if (!current) throw new Error("EPER_PERIPHERAL_NOT_FOUND");
      if (Number(current.version) !== input.expectedVersion) throw new Error("EPER_PERIPHERAL_VERSION_CONFLICT");
      if (current.lifecycle_status !== "REGISTERED" && current.lifecycle_status !== "CONFIGURED" &&
          current.lifecycle_status !== "SUSPENDED") {
        throw new Error("EPER_PERIPHERAL_CONFIGURATION_STATE_INVALID");
      }
      const nextVersion = await client.query<{ next_version: number | string }>(
        `SELECT coalesce(max(configuration_version), 0) + 1 AS next_version
           FROM eper_application_peripheral_configuration
          WHERE tenant_id = $1 AND application_id = $2 AND peripheral_id = $3`,
        [input.tenantId, input.applicationId, input.peripheralId],
      );
      const configurationVersion = Number(nextVersion.rows[0]?.next_version);
      await client.query(
        `INSERT INTO eper_application_peripheral_configuration
          (tenant_id, application_id, peripheral_id, configuration_version,
           adapter_key, adapter_version, settings, secret_reference, created_by,
           catalogue_type_key, catalogue_schema_version)
         VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb,$8,$9,$10,$11)`,
        [input.tenantId, input.applicationId, input.peripheralId, configurationVersion,
          config.adapterKey, config.adapterVersion, JSON.stringify(config.settings),
          config.secretReference ?? null, input.actorId,
          input.catalogueTypeKey, input.catalogueSchemaVersion],
      );
      const updated = await client.query<PeripheralRow>(
        `UPDATE eper_application_peripheral
            SET adapter_key = $4, adapter_version = $5,
                active_configuration_version = $6, lifecycle_status = 'CONFIGURED',
                version = version + 1, updated_by = $7, updated_at = clock_timestamp()
          WHERE tenant_id = $1 AND application_id = $2 AND peripheral_id = $3
          RETURNING tenant_id, application_id, peripheral_id, peripheral_kind, display_name,
                    adapter_key, adapter_version, lifecycle_status, active_configuration_version, version`,
        [input.tenantId, input.applicationId, input.peripheralId, config.adapterKey,
          config.adapterVersion, configurationVersion, input.actorId],
      );
      const row = updated.rows[0];
      if (!row) throw new Error("EPER_PERIPHERAL_CONFIGURE_RETURNED_NO_ROW");
      await this.audit(client, input, "peripheral.configure", input.peripheralId, {
        adapterKey: config.adapterKey, adapterVersion: config.adapterVersion,
        configurationVersion,
        catalogueTypeKey: input.catalogueTypeKey,
        catalogueSchemaVersion: input.catalogueSchemaVersion,
      });
      await client.query("COMMIT");
      return this.mapRegistration(row);
    } catch (error) {
      await this.rollback(client);
      throw error;
    } finally {
      client.release();
    }
  }

  async getConfiguration(
    scope: PeripheralAuthorizationScope,
    peripheralId: string,
    authorizationPermission: PeripheralReadAuthorizationPermission = "peripheral.read",
  ): Promise<PeripheralConfiguration | null> {
    this.validateAuthorizationScope(scope);
    this.validateId(peripheralId, "peripheralId");
    const client = await this.pool.connect();
    try {
      await client.query(authorizationPermission === "peripheral.read" ? "BEGIN READ ONLY" : "BEGIN");
      await this.setScope(client, scope);
      await this.assertAuthorized(client, scope, authorizationPermission);
      const result = await client.query<{
        adapter_key: string; adapter_version: string;
        settings: Record<string, unknown>; secret_reference: string | null;
      }>(
        `SELECT c.adapter_key, c.adapter_version, c.settings, c.secret_reference
           FROM eper_application_peripheral p
           JOIN eper_application_peripheral_configuration c
             ON c.tenant_id = p.tenant_id AND c.application_id = p.application_id
            AND c.peripheral_id = p.peripheral_id
            AND c.configuration_version = p.active_configuration_version
          WHERE p.tenant_id = $1 AND p.application_id = $2 AND p.peripheral_id = $3`,
        [scope.tenantId, scope.applicationId, peripheralId],
      );
      await client.query("COMMIT");
      const row = result.rows[0];
      return row ? {
        adapterKey: row.adapter_key,
        adapterVersion: row.adapter_version,
        settings: row.settings,
        ...(row.secret_reference ? { secretReference: row.secret_reference } : {}),
      } : null;
    } catch (error) {
      await this.rollback(client);
      throw error;
    } finally {
      client.release();
    }
  }

  async transition(input: TransitionPeripheralInput): Promise<PeripheralRegistration> {
    this.validateMutation(input);
    this.validateId(input.peripheralId, "peripheralId");
    if (!Number.isSafeInteger(input.expectedVersion) || input.expectedVersion < 1) {
      throw new Error("EPER_PERIPHERAL_EXPECTED_VERSION_INVALID");
    }
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");
      await this.setScope(client, input);
      await this.assertAuthorized(client, input, input.authorizationAction);
      const selected = await client.query<PeripheralRow>(
        `SELECT tenant_id, application_id, peripheral_id, peripheral_kind, display_name,
                adapter_key, adapter_version, lifecycle_status, active_configuration_version, version
           FROM eper_application_peripheral
          WHERE tenant_id = $1 AND application_id = $2 AND peripheral_id = $3
          FOR UPDATE`,
        [input.tenantId, input.applicationId, input.peripheralId],
      );
      const current = selected.rows[0];
      if (!current) throw new Error("EPER_PERIPHERAL_NOT_FOUND");
      if (Number(current.version) !== input.expectedVersion) throw new Error("EPER_PERIPHERAL_VERSION_CONFLICT");
      const nextStatus = transitionPeripheral(current.lifecycle_status, input.nextStatus);
      if (nextStatus === "ACTIVE") {
        const configuration = await client.query<{
          adapter_key: string; adapter_version: string; settings: Record<string, unknown>; secret_reference: string | null;
        }>(
          `SELECT adapter_key, adapter_version, settings, secret_reference
             FROM eper_application_peripheral_configuration
            WHERE tenant_id = $1 AND application_id = $2 AND peripheral_id = $3
              AND configuration_version = $4`,
          [input.tenantId, input.applicationId, input.peripheralId, current.active_configuration_version],
        );
        const row = configuration.rows[0];
        assertPeripheralConfiguredForActivation({
          status: current.lifecycle_status,
          adapterKey: current.adapter_key,
          adapterVersion: current.adapter_version,
          configuration: row ? {
            adapterKey: row.adapter_key, adapterVersion: row.adapter_version,
            settings: row.settings, ...(row.secret_reference ? { secretReference: row.secret_reference } : {}),
          } : null,
        });
      }
      const updated = await client.query<PeripheralRow>(
        `UPDATE eper_application_peripheral
            SET lifecycle_status = $4, version = version + 1,
                updated_by = $5, updated_at = clock_timestamp()
          WHERE tenant_id = $1 AND application_id = $2 AND peripheral_id = $3
          RETURNING tenant_id, application_id, peripheral_id, peripheral_kind, display_name,
                    adapter_key, adapter_version, lifecycle_status, active_configuration_version, version`,
        [input.tenantId, input.applicationId, input.peripheralId, nextStatus, input.actorId],
      );
      const result = updated.rows[0];
      if (!result) throw new Error("EPER_PERIPHERAL_TRANSITION_RETURNED_NO_ROW");
      await this.audit(client, input, "peripheral.lifecycle.transition", input.peripheralId, {
        from: current.lifecycle_status, to: nextStatus,
      });
      await client.query("COMMIT");
      return this.mapRegistration(result);
    } catch (error) {
      await this.rollback(client);
      throw error;
    } finally {
      client.release();
    }
  }

  private async setScope(client: AuditSqlClient, scope: PeripheralScope): Promise<void> {
    await client.query("SET LOCAL ROLE eper_application_peripheral_access");
    await client.query("SELECT set_config('eper.tenant_id', $1, true), set_config('eper.application_id', $2, true)",
      [scope.tenantId, scope.applicationId]);
  }

  private async assertAuthorized(
    client: AuditSqlClient,
    input: PeripheralAuthorizationScope,
    permission: PeripheralAuthorizationPermission,
  ): Promise<void> {
    await client.query(
      "SELECT public.eper_assert_application_peripheral_authorized($1, $2, $3, $4)",
      [input.tenantId, input.applicationId, input.actorId, permission],
    );
  }

  private validateAuthorizationScope(scope: PeripheralAuthorizationScope): void {
    this.validateScope(scope);
    this.validateId(scope.actorId, "actorId");
  }

  private async audit(
    client: AuditSqlClient,
    input: PeripheralAuditContext & PeripheralScope,
    action: string,
    peripheralId: string,
    payload: Record<string, unknown>,
  ): Promise<void> {
    await appendAuditEventInTransaction(client, {
      tenantId: input.tenantId, applicationId: input.applicationId,
      environment: input.environment, actorType: "human", actorId: input.actorId,
      action, outcome: "success", resourceType: "application-peripheral",
      resourceId: peripheralId, correlationId: input.correlationId,
      source: "api", operationName: action, payload,
    });
  }

  private mapRegistration(row: PeripheralRow): PeripheralRegistration {
    return {
      tenantId: row.tenant_id, applicationId: row.application_id,
      peripheralId: row.peripheral_id, kind: row.peripheral_kind,
      displayName: row.display_name, adapterKey: row.adapter_key,
      adapterVersion: row.adapter_version, status: row.lifecycle_status,
      configurationVersion: Number(row.active_configuration_version ?? 0),
      version: Number(row.version),
    };
  }

  private validateScope(scope: PeripheralScope): void {
    this.validateId(scope.tenantId, "tenantId");
    this.validateId(scope.applicationId, "applicationId");
  }

  private validateMutation(input: PeripheralAuditContext & PeripheralScope): void {
    this.validateScope(input);
    this.validateId(input.actorId, "actorId");
    if (!input.correlationId?.trim()) throw new Error("EPER_PERIPHERAL_CORRELATION_ID_REQUIRED");
    if (!["production", "uat", "sandbox"].includes(input.environment)) {
      throw new Error("EPER_PERIPHERAL_AUDIT_ENVIRONMENT_INVALID");
    }
  }

  private validateId(value: string, name: string): void {
    if (typeof value !== "string" || !value.trim() || value.length > 128) {
      throw new Error("EPER_PERIPHERAL_" + name.toUpperCase() + "_INVALID");
    }
  }

  private async rollback(client: AuditSqlClient): Promise<void> {
    try { await client.query("ROLLBACK"); } catch { /* preserve original failure */ }
  }
}
