-- Dedicated least-privilege database access for workflow outbox administration.
-- Login credentials are provisioned separately by the database operator.
-- This role is separate from the independently hosted outbox worker.
BEGIN;

DO $roles$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_catalog.pg_roles
    WHERE rolname = 'eper_workflow_outbox_admin_access'
  ) THEN
    CREATE ROLE eper_workflow_outbox_admin_access
      NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE
      NOINHERIT NOREPLICATION NOBYPASSRLS;
  END IF;
END
$roles$;

ALTER ROLE eper_workflow_outbox_admin_access
  NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE
  NOINHERIT NOREPLICATION NOBYPASSRLS;

GRANT USAGE ON SCHEMA public
  TO eper_workflow_outbox_admin_access;

-- Read-only access to immutable events and delivery inspection.
GRANT SELECT ON
  eper_workflow_outbox_events,
  eper_workflow_outbox_delivery
  TO eper_workflow_outbox_admin_access;

-- Only columns used by audited replay and reconciliation may be changed.
-- Attempts and claim generations remain under worker control.
GRANT UPDATE (
  delivery_status,
  available_at,
  locked_at,
  locked_by,
  delivered_at,
  last_error,
  updated_at
) ON eper_workflow_outbox_delivery
  TO eper_workflow_outbox_admin_access;

-- Read existing replay decisions and append new replay evidence.
GRANT SELECT, INSERT ON eper_workflow_outbox_replay_audit
  TO eper_workflow_outbox_admin_access;

-- Read and append administrator reconciliation evidence.
GRANT SELECT, INSERT ON eper_workflow_outbox_reconciliation_audit
  TO eper_workflow_outbox_admin_access;

-- Assignment authorization is performed only through the restricted
-- SECURITY DEFINER function installed by migration 033.

-- Append-only hash-chained audit writing.
GRANT INSERT ON eper_audit_events
  TO eper_workflow_outbox_admin_access;

GRANT SELECT ON eper_audit_chain_head
  TO eper_workflow_outbox_admin_access;

GRANT UPDATE (last_event_hash, updated_at)
  ON eper_audit_chain_head
  TO eper_workflow_outbox_admin_access;

COMMIT;
