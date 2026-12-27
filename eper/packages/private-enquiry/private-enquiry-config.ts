import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { resolve } from "node:path";

export interface PrivateEnquiryConfiguration {
  enquiry: {
    enabled: boolean;
    email: { enabled: boolean; destination: string };
    whatsapp: {
      enabled: boolean;
      destination: string;
      provider: "meta-cloud-api";
      phoneNumberId: string;
      accessToken: string;
      appSecret: string;
      verifyToken: string;
    };
    security: {
      rateLimitEnabled: boolean;
      rateLimitHmacKey: string;
      honeypotEnabled: boolean;
    };
  };
}

const EMPTY_CONFIGURATION: PrivateEnquiryConfiguration = {
  enquiry: {
    enabled: false,
    email: { enabled: false, destination: "" },
    whatsapp: {
      enabled: false,
      destination: "",
      provider: "meta-cloud-api",
      phoneNumberId: "",
      accessToken: "",
      appSecret: "",
      verifyToken: "",
    },
    security: { rateLimitEnabled: true, rateLimitHmacKey: "", honeypotEnabled: true },
  },
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function requiredString(value: unknown, field: string): string {
  if (typeof value !== "string") throw new Error(`PRIVATE_ENQUIRY_CONFIG_INVALID:${field}`);
  return value.trim();
}

function requiredBoolean(value: unknown, field: string): boolean {
  if (typeof value !== "boolean") throw new Error(`PRIVATE_ENQUIRY_CONFIG_INVALID:${field}`);
  return value;
}

/** Validate decrypted JSON without ever including secret values in thrown errors. */
export function validatePrivateEnquiryConfiguration(value: unknown): PrivateEnquiryConfiguration {
  if (!isRecord(value) || !isRecord(value.enquiry)) {
    throw new Error("PRIVATE_ENQUIRY_CONFIG_INVALID:enquiry");
  }
  const enquiry = value.enquiry;
  if (!isRecord(enquiry.email) || !isRecord(enquiry.whatsapp) || !isRecord(enquiry.security)) {
    throw new Error("PRIVATE_ENQUIRY_CONFIG_INVALID:channels");
  }
  const email = enquiry.email;
  const whatsapp = enquiry.whatsapp;
  const security = enquiry.security;
  const provider = whatsapp.provider;
  if (provider !== "meta-cloud-api") {
    throw new Error("PRIVATE_ENQUIRY_CONFIG_INVALID:whatsapp.provider");
  }
  const config: PrivateEnquiryConfiguration = {
    enquiry: {
      enabled: requiredBoolean(enquiry.enabled, "enquiry.enabled"),
      email: {
        enabled: requiredBoolean(email.enabled, "enquiry.email.enabled"),
        destination: requiredString(email.destination, "enquiry.email.destination"),
      },
      whatsapp: {
        enabled: requiredBoolean(whatsapp.enabled, "enquiry.whatsapp.enabled"),
        destination: requiredString(whatsapp.destination, "enquiry.whatsapp.destination"),
        provider,
        phoneNumberId: requiredString(whatsapp.phoneNumberId, "enquiry.whatsapp.phoneNumberId"),
        accessToken: requiredString(whatsapp.accessToken, "enquiry.whatsapp.accessToken"),
        appSecret: requiredString(whatsapp.appSecret, "enquiry.whatsapp.appSecret"),
        verifyToken: requiredString(whatsapp.verifyToken, "enquiry.whatsapp.verifyToken"),
      },
      security: {
        rateLimitEnabled: requiredBoolean(security.rateLimitEnabled, "enquiry.security.rateLimitEnabled"),
        rateLimitHmacKey: requiredString(security.rateLimitHmacKey, "enquiry.security.rateLimitHmacKey"),
        honeypotEnabled: requiredBoolean(security.honeypotEnabled, "enquiry.security.honeypotEnabled"),
      },
    },
  };
  if (config.enquiry.email.enabled && !config.enquiry.email.destination) {
    throw new Error("PRIVATE_ENQUIRY_CONFIG_INVALID:email_destination_required");
  }
  if (config.enquiry.whatsapp.enabled && (
    !config.enquiry.whatsapp.destination ||
    !config.enquiry.whatsapp.phoneNumberId ||
    !config.enquiry.whatsapp.accessToken ||
    !config.enquiry.whatsapp.appSecret ||
    !config.enquiry.whatsapp.verifyToken
  )) {
    throw new Error("PRIVATE_ENQUIRY_CONFIG_INVALID:whatsapp_credentials_required");
  }
  if (config.enquiry.enabled && config.enquiry.security.rateLimitEnabled && config.enquiry.security.rateLimitHmacKey.length < 32) {
    throw new Error("PRIVATE_ENQUIRY_CONFIG_INVALID:rate_limit_hmac_key_required");
  }
  return config;
}

/**
 * Decrypt the SOPS-encrypted JSON configuration at process startup.
 * SOPS_AGE_KEY or SOPS_AGE_KEY_FILE must be supplied by the runtime secret store.
 * Missing configuration fails closed: enquiry delivery remains disabled.
 */
export function loadPrivateEnquiryConfiguration(
  filePath?: string,
  environment: NodeJS.ProcessEnv = process.env,
  requireFile = false,
): PrivateEnquiryConfiguration {
  const absolutePath = resolve(
    filePath ?? environment.EPER_PRIVATE_ENQUIRY_CONFIG_FILE ?? "config/private-enquiry.enc.json",
  );
  if (!existsSync(absolutePath)) {
    if (requireFile) throw new Error("PRIVATE_ENQUIRY_CONFIG_FILE_REQUIRED");
    return structuredClone(EMPTY_CONFIGURATION);
  }
  if (!environment.SOPS_AGE_KEY && !environment.SOPS_AGE_KEY_FILE) {
    throw new Error("PRIVATE_ENQUIRY_CONFIG_DECRYPTION_KEY_REQUIRED");
  }
  let plaintext: string;
  try {
    plaintext = execFileSync("sops", ["--decrypt", absolutePath], {
      encoding: "utf8",
      env: environment,
      stdio: ["ignore", "pipe", "ignore"],
      timeout: 10_000,
      maxBuffer: 64 * 1024,
    });
  } catch {
    throw new Error("PRIVATE_ENQUIRY_CONFIG_DECRYPTION_FAILED");
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(plaintext);
  } catch {
    throw new Error("PRIVATE_ENQUIRY_CONFIG_INVALID_JSON");
  } finally {
    plaintext = "";
  }
  return validatePrivateEnquiryConfiguration(parsed);
}
