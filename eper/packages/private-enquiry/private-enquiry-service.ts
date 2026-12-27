export interface PublicEnquiryInput {
  name: string;
  email: string;
  organisation?: string;
  phone?: string;
  subject: string;
  message: string;
  website?: string;
}

export interface NormalizedPublicEnquiry {
  id: string;
  name: string;
  email: string;
  organisation: string | null;
  phone: string | null;
  subject: string;
  message: string;
  createdAt: string;
}

export type PublicEnquiryValidation =
  | { ok: true; value: Omit<NormalizedPublicEnquiry, "id" | "createdAt"> }
  | { ok: false; reason: "invalid_input" };

const clean = (value: unknown, max: number): string | null =>
  typeof value === "string" && value.trim().length > 0 && value.trim().length <= max
    ? value.trim()
    : null;

export function validatePublicEnquiry(value: unknown, options: { honeypotEnabled?: boolean } = {}): PublicEnquiryValidation {
  if (!value || typeof value !== "object" || Array.isArray(value)) return { ok: false, reason: "invalid_input" };
  const input = value as Record<string, unknown>;
  // Honeypot: bots that populate the hidden field are rejected without revealing the trap.
  if (options.honeypotEnabled !== false && typeof input.website === "string" && input.website.trim()) return { ok: false, reason: "invalid_input" };
  const name = clean(input.name, 120);
  const email = clean(input.email, 254);
  const organisation = input.organisation === undefined || input.organisation === "" ? null : clean(input.organisation, 160);
  const phone = input.phone === undefined || input.phone === "" ? null : clean(input.phone, 40);
  const subject = clean(input.subject, 160);
  const message = clean(input.message, 5000);
  if (!name || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      (input.organisation !== undefined && input.organisation !== "" && !organisation) ||
      (input.phone !== undefined && input.phone !== "" && !phone) ||
      !subject || !message) return { ok: false, reason: "invalid_input" };
  return { ok: true, value: { name, email, organisation, phone, subject, message } };
}

export interface PublicEnquiryStore {
  create(enquiry: NormalizedPublicEnquiry): Promise<void>;
  consumeRateLimit(keyHash: string, windowStart: Date, limit: number): Promise<boolean>;
}

export async function recordPublicEnquiry(
  input: unknown,
  store: PublicEnquiryStore,
  createId: () => string,
  now: () => Date = () => new Date(),
  options: { honeypotEnabled?: boolean } = {},
): Promise<{ ok: true; enquiryId: string } | { ok: false }> {
  const validated = validatePublicEnquiry(input, options);
  if (!validated.ok) return { ok: false };
  const id = createId();
  await store.create({ id, ...validated.value, createdAt: now().toISOString() });
  return { ok: true, enquiryId: id };
}
