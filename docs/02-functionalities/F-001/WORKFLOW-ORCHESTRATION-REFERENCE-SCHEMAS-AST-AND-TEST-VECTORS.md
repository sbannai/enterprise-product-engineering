# F-001 — Reference JSON Schemas, Canonical AST Fixtures and Deterministic Test Vectors

**Status:** Illustrative contract fixtures for review; not a ratified wire standard.  
**Evidence boundary:** Examples are proposed reference data only. They are not deployed API schemas, persisted database contracts, executable test files or evidence of evaluator behavior.

## 1. Fixture profile and compatibility boundary

The examples use JSON Schema Draft 2020-12 as a proposed interchange profile. The owning architecture group must confirm the repository's schema tooling, canonical JSON encoding, schema registry, identifier strategy and compatibility policy before implementation.

The examples intentionally avoid executable expressions. The AST is represented as tagged JSON objects. Every published workflow must pin:
- `languageId` and `languageVersion`;
- `evaluatorId` and `evaluatorVersion`;
- each function's semantic version;
- process-data and node input/output schema identifiers and digests;
- transformation identifier/version/digest;
- canonicalization profile identifier/version.

A schema identifier is immutable once published. A changed contract receives a new version and digest. The strings below are illustrative identifiers, not existing EPER registry entries.

## 2. Process-data envelope — illustrative JSON Schema

The following is a compact start-data envelope. Tenant, application and actor identity are deliberately absent: those values must come from trusted authenticated execution context, not caller-supplied business payload.

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://schemas.example.invalid/eper/f001/process-input/1.0.0",
  "title": "F-001 Process Input",
  "type": "object",
  "additionalProperties": false,
  "required": ["schemaVersion", "request"],
  "properties": {
    "schemaVersion": {
      "const": "1.0.0"
    },
    "request": {
      "type": "object",
      "additionalProperties": false,
      "required": ["requestReference", "requestedAmount"],
      "properties": {
        "requestReference": {
          "type": "string",
          "minLength": 1,
          "maxLength": 80
        },
        "requestedAmount": {
          "type": "string",
          "pattern": "^(0|[1-9][0-9]{0,11})\\.[0-9]{2}$"
        },
        "currency": {
          "type": "string",
          "pattern": "^[A-Z]{3}$"
        },
        "costCentre": {
          "type": ["string", "null"],
          "maxLength": 40
        }
      }
    }
  }
}
```

Money is represented as a canonical decimal string at the JSON boundary to avoid binary floating-point ambiguity. The schema pattern is illustrative; currency-specific scale, maximum amount, rounding and permitted currency codes require domain policy. A missing `costCentre` is different from explicit `null`.

## 3. AST envelope and node schema — illustrative JSON Schema

The AST envelope pins language semantics and carries exactly one root expression. The following subset demonstrates a strict envelope and a tagged node union; production schema composition must cover every approved operator and enforce type signatures.

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://schemas.example.invalid/eper/f001/expression/1.0.0",
  "title": "F-001 Expression",
  "type": "object",
  "additionalProperties": false,
  "required": ["languageId", "languageVersion", "root"],
  "properties": {
    "languageId": { "const": "eper.workflow.expr" },
    "languageVersion": { "const": "1.0.0" },
    "root": {
      "oneOf": [
        { "$ref": "#/$defs/literal" },
        { "$ref": "#/$defs/reference" },
        { "$ref": "#/$defs/comparison" },
        { "$ref": "#/$defs/boolean" },
        { "$ref": "#/$defs/unary" }
      ]
    }
  },
  "$defs": {
    "literal": {
      "type": "object",
      "additionalProperties": false,
      "required": ["kind", "valueType", "value"],
      "properties": {
        "kind": { "const": "literal" },
        "valueType": {
          "enum": ["BOOLEAN", "STRING", "DECIMAL", "NULL"]
        },
        "value": {}
      }
    },
    "reference": {
      "type": "object",
      "additionalProperties": false,
      "required": ["kind", "namespace", "path"],
      "properties": {
        "kind": { "const": "reference" },
        "namespace": {
          "enum": ["input", "process", "node", "branch", "system", "audit"]
        },
        "path": {
          "type": "array",
          "minItems": 1,
          "maxItems": 8,
          "items": {
            "type": "string",
            "pattern": "^[A-Za-z][A-Za-z0-9_]{0,63}$"
          }
        }
      }
    },
    "comparison": {
      "type": "object",
      "additionalProperties": false,
      "required": ["kind", "operator", "left", "right"],
      "properties": {
        "kind": { "const": "comparison" },
        "operator": { "enum": ["EQ", "NE", "LT", "LTE", "GT", "GTE"] },
        "left": { "$ref": "#/$defs/reference" },
        "right": { "$ref": "#/$defs/literal" }
      }
    },
    "boolean": {
      "type": "object",
      "additionalProperties": false,
      "required": ["kind", "operator", "operands"],
      "properties": {
        "kind": { "const": "boolean" },
        "operator": { "enum": ["AND", "OR"] },
        "operands": {
          "type": "array",
          "minItems": 2,
          "maxItems": 16,
          "items": { "$ref": "#/$defs/comparison" }
        }
      }
    },
    "unary": {
      "type": "object",
      "additionalProperties": false,
      "required": ["kind", "operator", "operand"],
      "properties": {
        "kind": { "const": "unary" },
        "operator": { "enum": ["IS_NULL", "IS_MISSING", "IS_PRESENT", "NOT"] },
        "operand": {
          "oneOf": [
            { "$ref": "#/$defs/reference" },
            { "$ref": "#/$defs/comparison" }
          ]
        }
      }
    }
  }
}
```

This illustrative schema intentionally models only a small subset. It is not complete enough for production: recursive AST depth, static type inference, operator-specific operand compatibility, decimal constraints, function registry references and resource budgets require semantic validation beyond JSON Schema.

## 4. Canonical AST examples

### 4.1 Approval threshold condition

Meaning: route to the approval path when the requested amount is greater than 10,000.00 in the workflow's declared currency context.

```json
{
  "languageId": "eper.workflow.expr",
  "languageVersion": "1.0.0",
  "root": {
    "kind": "comparison",
    "operator": "GT",
    "left": {
      "kind": "reference",
      "namespace": "input",
      "path": ["request", "requestedAmount"]
    },
    "right": {
      "kind": "literal",
      "valueType": "DECIMAL",
      "value": "10000.00"
    }
  }
}
```

The example assumes the schema/type checker resolves the decimal string as a DECIMAL literal, not as a STRING. Currency compatibility is a separate required validation.

### 4.2 Explicit null check

```json
{
  "languageId": "eper.workflow.expr",
  "languageVersion": "1.0.0",
  "root": {
    "kind": "unary",
    "operator": "IS_NULL",
    "operand": {
      "kind": "reference",
      "namespace": "input",
      "path": ["request", "costCentre"]
    }
  }
}
```

### 4.3 Presence check

```json
{
  "languageId": "eper.workflow.expr",
  "languageVersion": "1.0.0",
  "root": {
    "kind": "unary",
    "operator": "IS_PRESENT",
    "operand": {
      "kind": "reference",
      "namespace": "input",
      "path": ["request", "costCentre"]
    }
  }
}
```

Presence means the field exists. It does not mean the field is non-null or non-empty; those are distinct predicates.

## 5. Transformation contract example

Illustrative transformation from a request envelope to a review-task payload:

```json
{
  "transformationId": "request-to-review-task",
  "version": "1.0.0",
  "inputSchema": "eper.f001.process-input@1.0.0",
  "outputSchema": "eper.f001.review-task@1.0.0",
  "mappings": [
    {
      "target": "reference",
      "source": ["input", "request", "requestReference"],
      "operation": "COPY"
    },
    {
      "target": "amount",
      "source": ["input", "request", "requestedAmount"],
      "operation": "COPY"
    },
    {
      "target": "costCentre",
      "source": ["input", "request", "costCentre"],
      "operation": "COPY",
      "missingPolicy": "REJECT",
      "nullPolicy": "PRESERVE"
    }
  ],
  "outputPolicy": {
    "unknownTargetFields": "REJECT",
    "duplicateTargets": "REJECT",
    "partialCommit": false
  }
}
```

A production contract must additionally include schema digests, AST digests for non-COPY operations, classification metadata, explicit decimal/date conversion rules, canonicalization profile, maximum output size and approved declassification references. The example does not authorize any implicit classification downgrade.

## 6. Deterministic test vectors

The vectors below are normative candidates only after the truth table and decimal profile are ratified. They are deliberately expressed as input state and expected semantic result so they can later be implemented in language-neutral fixtures.

| Vector | Reference state / operation | Expected result | Reason |
|---|---|---|---|
| TV-001 | DECIMAL("12000.00") GT DECIMAL("10000.00") | TRUE | Exact decimal comparison |
| TV-002 | DECIMAL("10000.00") GT DECIMAL("10000.00") | FALSE | Strict greater-than |
| TV-003 | DECIMAL("9999.99") GT DECIMAL("10000.00") | FALSE | Exact boundary |
| TV-004 | costCentre = MISSING; IS_MISSING(costCentre) | TRUE | Missing is explicit |
| TV-005 | costCentre = NULL; IS_NULL(costCentre) | TRUE | Null is explicit |
| TV-006 | costCentre = MISSING; IS_NULL(costCentre) | FALSE | Missing is not null |
| TV-007 | costCentre = NULL; IS_PRESENT(costCentre) | TRUE | Field exists even when null |
| TV-008 | costCentre = MISSING; IS_PRESENT(costCentre) | FALSE | Field does not exist |
| TV-009 | TRUE AND UNKNOWN | UNKNOWN | Three-valued AND |
| TV-010 | FALSE AND UNKNOWN | FALSE | False dominates AND |
| TV-011 | TRUE OR UNKNOWN | TRUE | True dominates OR |
| TV-012 | FALSE OR UNKNOWN | UNKNOWN | Unknown remains unresolved |
| TV-013 | NOT UNKNOWN | UNKNOWN | Three-valued NOT |
| TV-014 | "100.00" STRING GT "20.00" DECIMAL | TYPE_ERROR | No implicit coercion |
| TV-015 | DECIMAL("1.25") + DECIMAL("2.75") | DECIMAL("4.00") | Exact decimal result |
| TV-016 | division by zero | DIVIDE_BY_ZERO | Stable typed error |
| TV-017 | unknown function/version | FUNCTION_UNAVAILABLE | No substitution |
| TV-018 | reference to secrets namespace | DATA_SCOPE_DENIED | Secret namespace unavailable |
| TV-019 | AST exceeds configured node/depth budget | BUDGET_EXCEEDED | No truncation |
| TV-020 | same canonical AST + same frozen snapshot + same pinned evaluator | Same typed result and result digest | Deterministic replay |

For canonical digest fixtures, test inputs must define UTF-8 encoding, object-key ordering, decimal normalization, timestamp normalization and Unicode normalization. Until a canonicalization algorithm/version is approved, no expected SHA-256 values should be fabricated or treated as stable.

## 7. Contract-validation checklist

Before a fixture can become an implementation contract, reviewers must verify:
- Schema identifier/version/digest are immutable and resolvable.
- JSON Schema validation is supplemented by semantic type checking.
- Unknown properties, unknown AST kinds and unknown functions fail closed.
- References are allow-listed by namespace, path, classification and caller/service purpose.
- Missing, null and empty values remain distinguishable.
- Decimal precision, scale, rounding and overflow are explicit.
- Transformation mappings cover each required output exactly once.
- Classification flow and declassification approvals are validated.
- Canonicalization is versioned and test vectors are language-neutral.
- Evaluation budgets are enforced at runtime, not only in the editor.
- Replay does not authorize repeating external side effects.
- Error and audit payloads never disclose restricted values.

## 8. Open decisions

The examples do not decide: final JSON Schema dialect/tooling; schema registry ownership and URI scheme; canonical JSON/hash profile; whether decimal values are strings or a tagged decimal encoding at every boundary; exact operator/type matrix; complete recursive AST schema; evaluator implementation language; classification taxonomy; declassification approval; and version-retention period.

## 9. Non-actions

Documentation-only reference fixtures. No production schema registry, API contract, evaluator, parser, transformation runner, database, migration, worker, provider, test suite, deployment or cloud resource was created or executed. All vectors remain proposed and unexecuted. Business UAT remains HOLD — NOT AUTHORIZED.
