export const DEFAULT_WORKFLOW_OUTBOX_MAX_ATTEMPTS = 8;

export function readWorkflowOutboxMaxAttempts(
  env: Readonly<Record<string, string | undefined>>,
): number {
  const name = "EPER_WORKFLOW_OUTBOX_MAX_ATTEMPTS";
  const raw = env[name]?.trim();

  if (!raw) return DEFAULT_WORKFLOW_OUTBOX_MAX_ATTEMPTS;
  if (!/^[0-9]+$/.test(raw)) {
    throw new Error(name + "_INVALID");
  }

  const value = Number(raw);
  if (!Number.isSafeInteger(value) || value < 1 || value > 100) {
    throw new Error(name + "_OUT_OF_RANGE");
  }

  return value;
}
