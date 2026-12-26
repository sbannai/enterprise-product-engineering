-- Audited, idempotent reconciliation decisions for ambiguous outbox outcomes.
-- The corresponding hash-chained audit event and delivery mutation are committed
-- together by the reconciliation service.
BEGIN;

CREATE TABLE eper_workflow_outbox_reconciliation_audit (
  tenant_id varchar(128) NOT NULL,
  application_id varchar(128) NOT NULL,
  reconciliation_id uuid NOT NULL,
  event_id uuid NOT NULL,
  actor_id varchar(128) NOT NULL
    CHECK (length(btrim(actor_id)) BETWEEN 1 AND 128),
  decision varchar(32) NOT NULL
    CHECK (decision IN ('confirm_delivered', 'confirm_safe_to_retry')),
  reason varchar(2000) NOT NULL
    CHECK (length(btrim(reason)) BETWEEN 1 AND 2000),
  idempotency_key varchar(128) NOT NULL
    CHECK (length(btrim(idempotency_key)) BETWEEN 16 AND 128),
  prior_attempts integer NOT NULL CHECK (prior_attempts >= 0),
  prior_last_error varchar(2000),
  audit_event_id uuid NOT NULL
    REFERENCES public.eper_audit_events(event_id)
    ON DELETE RESTRICT,
  reconciled_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  PRIMARY KEY (tenant_id, application_id, reconciliation_id),
  UNIQUE (tenant_id, application_id, idempotency_key),
  FOREIGN KEY (tenant_id, application_id, event_id)
    REFERENCES eper_workflow_outbox_delivery
      (tenant_id, application_id, event_id)
    ON DELETE RESTRICT
);

CREATE INDEX eper_workflow_outbox_reconciliation_event_idx
  ON eper_workflow_outbox_reconciliation_audit
    (tenant_id, application_id, event_id, reconciled_at DESC);

CREATE OR REPLACE FUNCTION eper_reject_workflow_outbox_reconciliation_mutation()
RETURNS trigger LANGUAGE plpgsql AS $function$
BEGIN
  RAISE EXCEPTION 'EPER_WORKFLOW_OUTBOX_RECONCILIATION_AUDIT_APPEND_ONLY'
    USING ERRCODE = 'integrity_constraint_violation';
END;
$function$;

CREATE TRIGGER eper_workflow_outbox_reconciliation_no_update
  BEFORE UPDATE ON eper_workflow_outbox_reconciliation_audit
  FOR EACH ROW
  EXECUTE FUNCTION eper_reject_workflow_outbox_reconciliation_mutation();

CREATE TRIGGER eper_workflow_outbox_reconciliation_no_delete
  BEFORE DELETE ON eper_workflow_outbox_reconciliation_audit
  FOR EACH ROW
  EXECUTE FUNCTION eper_reject_workflow_outbox_reconciliation_mutation();

CREATE TRIGGER eper_workflow_outbox_reconciliation_no_truncate
  BEFORE TRUNCATE ON eper_workflow_outbox_reconciliation_audit
  FOR EACH STATEMENT
  EXECUTE FUNCTION eper_reject_workflow_outbox_reconciliation_mutation();

ALTER TABLE eper_workflow_outbox_reconciliation_audit
  ENABLE ROW LEVEL SECURITY;
ALTER TABLE eper_workflow_outbox_reconciliation_audit
  FORCE ROW LEVEL SECURITY;

CREATE POLICY tenant_application_isolation
  ON eper_workflow_outbox_reconciliation_audit
  USING (
    tenant_id = current_setting('eper.tenant_id', true)
    AND application_id = current_setting('eper.application_id', true)
  )
  WITH CHECK (
    tenant_id = current_setting('eper.tenant_id', true)
    AND application_id = current_setting('eper.application_id', true)
  );

COMMIT;
