import type { SqlPool } from "../payments/postgres-payment-store.js";
import type { NormalizedPublicEnquiry, PublicEnquiryStore } from "./private-enquiry-service.js";

/** Stores public enquiries without coupling this feature to payment or customer-identity roles. */
export class PostgresPublicEnquiryStore implements PublicEnquiryStore {
  constructor(private readonly pool: SqlPool) {}

  private async query<Row = Record<string, unknown>>(sql: string, values: unknown[] = []) {
    const client = await this.pool.connect();
    try {
      return await client.query<Row>(sql, values);
    } finally {
      client.release();
    }
  }

  async consumeRateLimit(keyHash: string, windowStart: Date, limit: number): Promise<boolean> {
    const result = await this.query(
      `INSERT INTO public_website_enquiry_rate_limits (key_hash, window_start, request_count)
       VALUES ($1, $2::timestamptz, 1)
       ON CONFLICT (key_hash, window_start)
       DO UPDATE SET request_count = public_website_enquiry_rate_limits.request_count + 1
       WHERE public_website_enquiry_rate_limits.request_count < $3
       RETURNING request_count`,
      [keyHash, windowStart.toISOString(), limit],
    );
    return (result.rowCount ?? result.rows.length) > 0;
  }

  async create(enquiry: NormalizedPublicEnquiry): Promise<void> {
    await this.pool.query(
      `INSERT INTO public_website_enquiries
        (id, name, email, organisation, phone, subject, message, created_at, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8::timestamptz, 'received')`,
      [enquiry.id, enquiry.name, enquiry.email, enquiry.organisation, enquiry.phone,
        enquiry.subject, enquiry.message, enquiry.createdAt],
    );
  }
}
