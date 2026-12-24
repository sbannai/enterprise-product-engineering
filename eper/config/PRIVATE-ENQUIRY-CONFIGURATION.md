# Private enquiry configuration

EPER's private website-enquiry destinations and provider credentials belong in one
SOPS-encrypted JSON file. Never commit the decrypted file or an age identity.

## Files

- `config/private-enquiry.example.json`: safe template containing no real destinations or credentials.
- `config/private-enquiry.enc.json`: encrypted runtime configuration; create this locally and commit only the encrypted output.
- `packages/private-enquiry/private-enquiry-config.ts`: server-side loader and schema validation.

## Key setup

1. Install the SOPS and age command-line tools in the trusted configuration workstation and the runtime image.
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
`SOPS_AGE_KEY` through the runtime's secret injection mechanism. Install the SOPS
binary in the runtime image. The application reads
`config/private-enquiry.enc.json` by default; override the path with
`EPER_PRIVATE_ENQUIRY_CONFIG_FILE` if required.

The loader fails closed if the encrypted file is absent (all channels disabled),
if the decryption identity is absent, or if decryption/schema validation fails.
It suppresses SOPS stderr and never includes credential values in its errors.

## GitHub Actions and hosting

The encrypted file is safe to store in Git. CI does not need the decryption key
unless a specific workflow genuinely needs to validate the decrypted configuration.
Do not expose the age private identity to general build/test jobs.

The live service needs its own runtime key injection. GitHub Actions repository
secrets are not automatically available to a running Render service. Do not add
private destinations or Meta credentials to ordinary workflow variables.

## Operational safeguards

- Keep enquiry delivery disabled until the destination and provider setup are approved.
- Keep WhatsApp disabled until Meta onboarding and required templates/webhooks are ready.
- Rotate the age identity by re-encrypting the configuration for the new public recipient,
  deploying the new runtime identity, verifying decryption, then retiring the old identity.
- Back up the private identity securely; loss of the identity means the encrypted file
  cannot be decrypted.
- Do not print decrypted configuration or enquiry payloads in application logs.
