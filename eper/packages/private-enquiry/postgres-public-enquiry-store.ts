import type { Pool } from "pg";
import type { NormalizedPublicEnquiry, PublicEnquiryStore } from "./private-enquiry-service.js";

/** Stores public enquiries without coupling this feature to payment or customer-identity roles. */
export class PostgresPublicEnquiryStore implements PublicEnquiryStore {
  constructor(private readonly pool: Pick<Pool, "query">) {}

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
