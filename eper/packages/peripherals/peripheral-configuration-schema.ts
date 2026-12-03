export type PeripheralConfigurationSchema = Record<string, unknown>;

const invalid = (): never => {
  throw new Error("EPER_PERIPHERAL_CONFIGURATION_SCHEMA_VALIDATION_FAILED");
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);

const isNonNegativeInteger = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value) && value >= 0;

function validateSchema(
  schema: unknown,
  depth = 0,
): asserts schema is PeripheralConfigurationSchema {
  if (depth > 8 || !isRecord(schema)) invalid();
  const definition = schema as Record<string, unknown>;

  const supportedTypes = [
    "object", "array", "string", "number", "integer", "boolean",
  ];
  const type = definition.type;

  if (typeof type !== "string" || !supportedTypes.includes(type)) invalid();

  if (definition.enum !== undefined && !Array.isArray(definition.enum)) invalid();

  if (type === "object") {
    if (definition.properties !== undefined && !isRecord(definition.properties)) invalid();

    if (definition.required !== undefined &&
        (!Array.isArray(definition.required) ||
         definition.required.some((key) => typeof key !== "string"))) {
      invalid();
    }

    if (definition.additionalProperties !== undefined &&
        typeof definition.additionalProperties !== "boolean") {
      invalid();
    }

    const properties = (definition.properties ?? {}) as Record<string, unknown>;
    for (const childSchema of Object.values(properties)) {
      validateSchema(childSchema, depth + 1);
    }
  }

  if (type === "array") {
    if (definition.items === undefined) invalid();
    validateSchema(definition.items, depth + 1);

    for (const key of ["minItems", "maxItems"] as const) {
      if (definition[key] !== undefined && !isNonNegativeInteger(definition[key])) invalid();
    }

    if (typeof definition.minItems === "number" &&
        typeof definition.maxItems === "number" &&
        definition.minItems > definition.maxItems) invalid();
  }

  if (type === "string") {
    for (const key of ["minLength", "maxLength"] as const) {
      if (definition[key] !== undefined && !isNonNegativeInteger(definition[key])) invalid();
    }

    if (typeof definition.minLength === "number" &&
        typeof definition.maxLength === "number" &&
        definition.minLength > definition.maxLength) invalid();
  }

  if (type === "number" || type === "integer") {
    for (const key of ["minimum", "maximum"] as const) {
      if (definition[key] !== undefined &&
          (typeof definition[key] !== "number" || !Number.isFinite(definition[key]))) {
        invalid();
      }
    }

    if (typeof definition.minimum === "number" &&
        typeof definition.maximum === "number" &&
        definition.minimum > definition.maximum) invalid();
  }
}

function assertValueMatchesSchema(
  value: unknown,
  schema: PeripheralConfigurationSchema,
  depth = 0,
): void {
  if (depth > 8) invalid();

  const type = schema.type;
  const matches =
    type === "object" ? isRecord(value) :
    type === "array" ? Array.isArray(value) :
    type === "string" ? typeof value === "string" :
    type === "number" ? typeof value === "number" && Number.isFinite(value) :
    type === "integer" ? typeof value === "number" && Number.isSafeInteger(value) :
    type === "boolean" ? typeof value === "boolean" :
    false;

  if (!matches) invalid();

  if (Array.isArray(schema.enum) &&
      !schema.enum.some((item) => Object.is(item, value))) invalid();

  if (type === "object") {
    const object = value as Record<string, unknown>;
    const properties = (schema.properties ?? {}) as Record<string, PeripheralConfigurationSchema>;
    const required = (schema.required ?? []) as string[];

    if (required.some((key) => !Object.hasOwn(object, key))) invalid();

    if (schema.additionalProperties === false &&
        Object.keys(object).some((key) => !Object.hasOwn(properties, key))) invalid();

    for (const [key, item] of Object.entries(object)) {
      const childSchema = properties[key];
      if (childSchema) assertValueMatchesSchema(item, childSchema, depth + 1);
    }
    return;
  }

  if (type === "array") {
    const items = value as unknown[];
    if (typeof schema.minItems === "number" && items.length < schema.minItems) invalid();
    if (typeof schema.maxItems === "number" && items.length > schema.maxItems) invalid();

    for (const item of items) {
      assertValueMatchesSchema(
        item,
        schema.items as PeripheralConfigurationSchema,
        depth + 1,
      );
    }
    return;
  }

  if (type === "string") {
    const string = value as string;
    if (typeof schema.minLength === "number" && string.length < schema.minLength) invalid();
    if (typeof schema.maxLength === "number" && string.length > schema.maxLength) invalid();
  }

  if (type === "number" || type === "integer") {
    const number = value as number;
    if (typeof schema.minimum === "number" && number < schema.minimum) invalid();
    if (typeof schema.maximum === "number" && number > schema.maximum) invalid();
  }
}

export function assertPeripheralConfigurationMatchesSchema(
  value: unknown,
  schema: PeripheralConfigurationSchema,
): void {
  validateSchema(schema);
  assertValueMatchesSchema(value, schema);
}
