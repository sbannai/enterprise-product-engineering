# Private enquiry configuration

EPER's private website-enquiry destinations and provider credentials belong in one
SOPS-encrypted JSON file. Never commit the decrypted file or an age identity.

## Files

- `config/private-enquiry.example.json`: safe template containing no real destinations or credentials.
- `config/private-enquiry.enc.json`: encrypted runtime configuration; create this locally and commit only the encrypted output.
- `packages/private-enquiry/private-enquiry-config.ts`: server-side loader and schema validation.

## Key setup

1. Install SOPS and age on the trusted configuration workstation. Install the SOPS binary in the API runtime image; the age private identity is supplied separately at runtime.
2. Generate an age identity once: `age-keygen -o ~/.config/sops/age/keys.txt`.
3. Keep the private identity file offline or in the hosting provider's protected secret store. Never commit it.
4. The EPER setup recipient is recorded in `config/private-enquiry.age-recipient.txt`. This is public information and is safe to commit; use it when encrypting. The matching private identity is supplied separately to each runtime.
5. Use the generated public recipient recorded in `config/private-enquiry.age-recipient.txt` when encrypting. Copy the example JSON to a private working file, fill in the approved destination and credentials, and keep that plaintext file outside the repository.
6. Encrypt it using the public recipient:
   `sops --encrypt --age <AGE_PUBLIC_RECIPIENT> --input-type json --output config/private-enquiry.enc.json /secure/path/private-enquiry.json`
7. Verify locally by decrypting to stdout and checking the structure. Do not paste decrypted output into logs, tickets or chat.
8. Commit only `config/private-enquiry.enc.json`.

## Runtime

Set `SOPS_AGE_KEY_FILE` to the protected path of the age private identity, or provide
`SOPS_AGE_KEY` through a protected runtime injection mechanism. Never copy the
private identity into the image or repository. The application reads
`config/private-enquiry.enc.json` by default; override the path with
`EPER_PRIVATE_ENQUIRY_CONFIG_FILE` if required.

Locally, a missing encrypted configuration defaults to disabled. In production,
when `EPER_PRIVATE_ENQUIRY_ENABLED` is not exactly `true`, the enquiry feature
remains disabled without requiring decryption. When that production gate is
`true`, the encrypted file and age identity are required; missing files,
missing identities, decryption failures, disabled enquiry configuration, and
schema validation failures stop startup. The loader suppresses SOPS stderr and
never includes credential values in its errors.

## GitHub Actions and hosting

The encrypted file is safe to store in Git. CI does not need the decryption key
unless a specific workflow genuinely needs to validate the decrypted configuration.
Do not expose the age private identity to general build/test jobs.

The live service needs its own runtime key injection. GitHub Actions repository
secrets are not automatically available to a running Render service. Do not add
private destinations or Meta credentials to ordinary workflow variables.

## Public enquiry database and rate limiting

Enable the submission route only after the dedicated database and migration are ready:

- Set `enquiry.enabled: true` in the encrypted configuration and `EPER_PRIVATE_ENQUIRY_ENABLED=true` in the runtime environment. Both gates must be enabled before the API creates the dedicated enquiry database pool; either one being false leaves the route unavailable.
- In production, if `EPER_PRIVATE_ENQUIRY_ENABLED` is not exactly `true`, the route remains disabled and the encrypted configuration is not decrypted. If the gate is `true`, startup requires the encrypted configuration, age identity, and a valid configuration with `enquiry.enabled: true`.
- `EPER_PRIVATE_ENQUIRY_DATABASE_URL` — dedicated PostgreSQL URL; never reuse the payment URL.
- The rate-limit HMAC key is `enquiry.security.rateLimitHmacKey` inside the SOPS-encrypted configuration. It must be an independent random secret of at least 32 characters. Do not inject it through a separate environment variable; rotate it by updating and re-encrypting the configuration.

The endpoint applies a database-backed fixed-window limit of five submissions per 15-minute window, keyed by an HMAC of the TCP peer address. It does not trust visitor-supplied `X-Forwarded-For` headers. If the hosting proxy makes every request appear to originate from one shared peer address, this limit will be shared by all visitors; validate the actual hosting network path before enabling the public endpoint. A proxy-aware client-IP policy must be explicitly designed and tested rather than trusting arbitrary forwarding headers.

Before enabling the route:

1. Run `npm run migrate:private-enquiry` with the dedicated migration-owner credential.
2. Apply `scripts/grant-private-enquiry-runtime.sql` using the table owner or an authorized database administrator.
3. Verify the effective privileges for `eper_private_enquiry_runtime` on both tables. Do not enable the route until the checks pass.

For example, execute the grants script using an authorized database-administration connection:

```bash
psql "$EPER_PRIVATE_ENQUIRY_DATABASE_ADMIN_URL" -v ON_ERROR_STOP=1 -f scripts/grant-private-enquiry-runtime.sql
```

Do not grant the runtime role SELECT on enquiry content, DELETE, TRUNCATE, schema ownership, or access to unrelated tables. Use a separate migration-owner role. The rate-limit table contains keyed hashes rather than raw IP addresses. Retain only the current and previous 15-minute windows plus a 24-hour operational buffer; run this cleanup daily using a separate maintenance credential, not the application runtime role:

```sql
DELETE FROM public_website_enquiry_rate_limits
WHERE window_start < now() - interval '24 hours';
```

If the rate-limit store or HMAC key is unavailable, the submission endpoint fails closed.

## Operational safeguards

- Keep enquiry delivery disabled until the destination and provider setup are approved.
- Keep WhatsApp disabled until Meta onboarding and required templates/webhooks are ready.
- Rotate the age identity by re-encrypting the configuration for the new public recipient,
  deploying the new runtime identity, verifying decryption, then retiring the old identity.
- Back up the private identity securely; loss of the identity means the encrypted file
  cannot be decrypted.
- Do not print decrypted configuration or enquiry payloads in application logs.

### Daily rate-limit retention maintenance

The application runtime role must never perform retention cleanup. Use a
dedicated maintenance login, with permission to delete rows only from
`public_website_enquiry_rate_limits`.

Provision the maintenance role separately through the approved database
administration process. For example, after creating the role:

    GRANT USAGE ON SCHEMA public TO eper_private_enquiry_maintenance;
    GRANT SELECT (window_start) ON public.public_website_enquiry_rate_limits
      TO eper_private_enquiry_maintenance;
    GRANT DELETE ON public.public_website_enquiry_rate_limits
      TO eper_private_enquiry_maintenance;

Do not grant this role access to enquiry content or unrelated tables. Supply
its database credential through a protected operational credential-injection
mechanism, separately from the application runtime and migration-owner
credentials. Do not commit the credential or expose it in logs.

Run the repository script once daily using that maintenance credential:

    psql "$EPER_PRIVATE_ENQUIRY_MAINTENANCE_DATABASE_URL" -v ON_ERROR_STOP=1 -f scripts/cleanup-private-enquiry-rate-limits.sql

Schedule this command through the approved hosting or operations scheduler.
Monitor execution failures. Do not add cleanup to the API request path or
application runtime store.

The script deletes only rate-limit records older than 24 hours. It never
deletes enquiry submissions.
