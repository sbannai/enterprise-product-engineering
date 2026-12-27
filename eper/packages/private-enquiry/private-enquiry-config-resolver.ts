import {
  loadPrivateEnquiryConfiguration,
  validatePrivateEnquiryConfiguration,
  type PrivateEnquiryConfiguration,
} from "./private-enquiry-config.js";

export interface ResolvePrivateEnquiryConfigurationOptions {
  environment?: NodeJS.ProcessEnv;
  localConfigPath?: string;
}

/**
 * Resolve private-enquiry configuration through SOPS/age.
 * Production remains disabled unless explicitly enabled by its runtime gate.
 * When enabled, the encrypted configuration and age identity are mandatory.
 */
export async function resolvePrivateEnquiryConfiguration(
  options: ResolvePrivateEnquiryConfigurationOptions = {},
): Promise<PrivateEnquiryConfiguration> {
  const environment = options.environment ?? process.env;
  const production = environment.NODE_ENV === "production";
  const explicitlyEnabled = environment.EPER_PRIVATE_ENQUIRY_ENABLED === "true";

  if (production && !explicitlyEnabled) {
    return validatePrivateEnquiryConfiguration({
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
        security: {
          rateLimitEnabled: true,
          rateLimitHmacKey: "",
          honeypotEnabled: true,
        },
      },
    });
  }

  const configuration = loadPrivateEnquiryConfiguration(
    options.localConfigPath,
    environment,
    production && explicitlyEnabled,
  );

  if (production && !configuration.enquiry.enabled) {
    throw new Error("PRIVATE_ENQUIRY_PRODUCTION_CONFIG_DISABLED");
  }

  return configuration;
}
