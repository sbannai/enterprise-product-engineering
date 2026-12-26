-- Add a terminal needs_attention state for ambiguous provider outcomes.
-- Ambiguous outcomes require explicit reconciliation; they are never retried automatically.
BEGIN;

ALTER TABLE public.eper_workflow_outbox_delivery
  DROP CONSTRAINT eper_workflow_outbox_delivery_delivery_status_check;

ALTER TABLE public.eper_workflow_outbox_delivery
  ADD CONSTRAINT eper_workflow_outbox_delivery_delivery_status_check
  CHECK (
    delivery_status IN (
      'pending',
      'processing',
      'delivered',
      'dead_letter',
      'needs_attention'
    )
  );

COMMENT ON COLUMN public.eper_workflow_outbox_delivery.delivery_status
  IS 'Delivery state; needs_attention requires explicit audited reconciliation and is excluded from automatic retry';

COMMIT;
