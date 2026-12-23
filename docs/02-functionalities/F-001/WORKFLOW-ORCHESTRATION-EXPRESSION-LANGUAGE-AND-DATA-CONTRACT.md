# F-001 — Workflow Expression Language, Process Data Contracts and Deterministic Transformations

**Status:** Proposed design contract for product, architecture, security and data-governance review  
**Evidence boundary:** This document specifies intended behavior. It does not assert that an expression parser, schema registry, runtime evaluator or policy engine implements it. No code, schema, migration or runtime configuration is authorized.

## 1. Purpose and design principles

Workflow conditions and transformations determine which business actions occur and what data reaches downstream tasks. Their semantics must be stable across retries, worker restarts, version upgrades, audit replay and active-instance lifetime.

The proposed contract is:
- **Declarative:** expressions are data/AST, never executable source supplied to a general-purpose runtime.
- **Deterministic:** identical versioned inputs produce identical typed outputs.
- **Pure:** evaluation has no I/O, mutation, provider calls, clock reads or hidden state.
- **Typed:** schemas and operators define accepted values and coercion; implicit coercion is prohibited.
- **Scoped:** evaluation sees only explicitly authorized process data and approved context.
- **Bounded:** depth, node count, collection size and evaluation cost are limited.
- **Versioned:** expression semantics, schemas, functions and normalization rules are pinned to the workflow version.
- **Auditable:** decisions retain enough non-sensitive metadata to explain and reproduce the result without copying secrets into logs.

## 2. Expression representation and language boundary

The preferred representation is a versioned, typed abstract syntax tree (AST) encoded as validated JSON. A human-readable editor may render the AST as a constrained expression, but the stored AST is authoritative. A textual syntax, if selected, must parse into the same canonical AST; raw text must never be evaluated directly.

Proposed AST node kinds:
- Literal: null, boolean, bounded decimal, string, date, timestamp, duration, enum value.
- Reference: an allow-listed path into the current process-data snapshot or approved immutable execution metadata.
- Unary: NOT, IS_NULL, IS_MISSING, IS_PRESENT, NEGATE (numeric only).
- Boolean: AND, OR with explicitly defined three-valued truth tables.
- Comparison: EQ, NE, LT, LTE, GT, GTE, IN, CONTAINS, STARTS_WITH, ENDS_WITH.
- Arithmetic: ADD, SUBTRACT, MULTIPLY, DIVIDE, MODULO with explicit numeric type and overflow behavior.
- Conditional: IF with typed branches; evaluation rules must define whether both branches are type-checked and whether only the selected branch is evaluated.
- Collection: bounded literal arrays/objects and approved deterministic projections.
- Function: only a registry entry with stable name, semantic version, typed signature and declared cost.

Not in scope / prohibited:
- JavaScript, Python, SQL fragments, shell, templates with executable interpolation or general-purpose scripting.
- eval/exec, reflection, dynamic property access, prototype traversal, class loading, arbitrary recursion, user-defined functions or plugins.
- Network/file/database access, environment variables, secrets, provider APIs, random values, current time, locale-dependent behavior or mutable global state.
- Regular-expression features with unbounded/backtracking behavior unless a separately reviewed safe subset and cost bound is approved.
- Dynamic code generation, indirect function invocation and implicit object-method calls.

Unknown AST node kinds, operators, functions or semantic versions fail closed at publication and execution.

## 3. Type system and value semantics

The evaluator uses explicit types: BOOLEAN, STRING, DECIMAL, INTEGER (if separately required), DATE, TIMESTAMP, DURATION, ENUM, OBJECT, ARRAY and NULL. MISSING is a distinct lookup outcome, not a stored business value. Binary floating-point must not be used for money or exact decimal business thresholds.

Rules:
1. No implicit string/number/boolean/date coercion.
2. Decimal precision, scale, rounding mode and overflow behavior are declared per schema/operator.
3. Date and timestamp values use canonical formats; timestamps are UTC instants. Business timezone/calendar calculations belong to explicit versioned SLA/calendar policy, not evaluator-local timezone.
4. String comparison and normalization are deterministic and versioned. Locale-sensitive collation is prohibited unless the locale is an explicit versioned input.
5. Object keys are schema-defined; unknown fields are rejected or quarantined according to an explicit ingestion contract, never silently promoted into trusted fields.
6. Array ordering is preserved where semantically meaningful. Set-like comparison requires an explicit operator and canonical element identity.
7. Equality across different types is false or a typed evaluation error according to the ratified operator contract; never rely on host-language coercion.

### 3.1 Missing, null and three-valued logic

A reference resolves to exactly one of: VALUE, NULL or MISSING. These states must not collapse.

Proposed truth tables use TRUE, FALSE and UNKNOWN:
- Comparison involving MISSING or NULL returns UNKNOWN unless an explicit IS_MISSING / IS_NULL / IS_PRESENT operator is used.
- NOT UNKNOWN = UNKNOWN.
- FALSE AND UNKNOWN = FALSE; TRUE AND UNKNOWN = UNKNOWN.
- TRUE OR UNKNOWN = TRUE; FALSE OR UNKNOWN = UNKNOWN.
- An exclusive gateway treats UNKNOWN as non-matching. If no edge matches, the configured default/error route applies; if multiple edges match, ambiguity fails closed.
- A default route is not a substitute for validation: required references and impossible type states should be rejected before publication where statically detectable.

Product and architecture owners must ratify these semantics before implementation.

## 4. Function registry and deterministic evaluation

Only built-in, allow-listed functions may be used. Each registry entry includes function ID, semantic version, input/output types, null/missing behavior, purity declaration, maximum input size, cost class, deprecation state and test vectors.

Candidate initial functions (subject to approval): COALESCE_EXPLICIT, LENGTH, LOWER_ASCII, UPPER_ASCII, TRIM_ASCII, DECIMAL_ABS, MIN, MAX, DATE_ADD_DURATION and DATE_COMPARE. This is a proposal, not an assertion that these functions exist.

No function may read current time, random state, network, filesystem, database, environment, process identity or mutable configuration. A time-dependent decision receives an explicit immutable timestamp/clock snapshot as an input value. Hashing/canonicalization functions require a defined algorithm and canonical encoding.

Evaluator execution contract:
- Input is a frozen snapshot identified by process instance, workflow version, node execution and snapshot digest.
- The evaluator returns a typed result or a stable, classified error; it does not mutate the snapshot.
- The selected branch, AST digest, evaluator semantic version, referenced schema versions, input digest and result digest are recorded.
- Audit metadata must not include raw sensitive values. Evidence should prefer digests, field identifiers and safe error codes.
- Replay uses the original evaluator and function semantic versions. If unavailable, replay is blocked or routed to an explicit compatibility process; silently substituting newer semantics is prohibited.

## 5. Process-variable schema and namespaces

Every workflow version pins a process-data schema version and a schema digest. Proposed namespaces:

| Namespace | Purpose | Mutability |
|---|---|---|
| input | Validated start/request payload | Immutable snapshot; correction is a new revision |
| process | Workflow-owned business variables | Versioned writes through declared mappings |
| node | Current node's validated input/output | Node execution scoped; output append-only |
| branch | Parallel branch-local values | Branch scoped; explicit merge required |
| system | Trusted execution metadata (IDs, version, timestamps) | Read-only to workflow authors |
| secrets | Secret references resolved only by an authorized service | Never exposed to expressions or UI |
| audit | Decision/evidence references and history | Append-only/read-only |

A variable declaration includes stable key, namespace, type, schema reference, required/optional status, default policy, classification, owner, allowed readers/writers, retention category and compatibility rule. Names are stable identifiers; display labels may change without changing the key.

A workflow author cannot declare or overwrite trusted system fields. Client-provided tenant, application, actor, permission, role, secret or authorization values are never accepted as trusted context. Tenant/application/actor scope is supplied by authenticated server-side execution context and enforced at each data access boundary.

## 6. Data classification, authorization and minimization

Each field is assigned an approved classification (for example PUBLIC, INTERNAL, CONFIDENTIAL, RESTRICTED) by the data owner; the exact taxonomy and legal mapping remain open. Classification is not inferred from a field name.

- Expressions may reference only fields explicitly allowed for the workflow/node purpose.
- RESTRICTED and secret material are unavailable to the evaluator by default. Where a derived boolean decision is legitimately required, a separately authorized policy service may return a narrow decision token without disclosing the underlying value.
- Field-level access is checked server-side at publication and execution; publication-time approval does not replace action-time authorization.
- Error messages, traces, metrics, screenshots and audit metadata must redact values according to classification.
- Data minimization applies to node input/output contracts; nodes receive only fields they need.
- Cross-tenant and cross-application references are rejected even if a caller can guess a key or identifier.
- Export, debug and replay tooling must preserve the same scope and redaction controls.

## 7. Transformation contracts

A transformation is a pure, versioned mapping from declared input schema to declared output schema. It has a stable ID, version, AST digest, input/output schema digests, field mapping, classification flow, null/missing policy, numeric/date semantics and maximum resource budget.

Validation rules:
1. Every output field is produced exactly once by a mapping or approved default rule.
2. Required output fields cannot be missing or null unless schema permits it.
3. Type narrowing, precision loss, truncation and lossy date conversion are rejected unless explicitly declared and approved.
4. Sensitive-to-less-sensitive flow requires an approved declassification rule and owner approval; absence of approval blocks publication.
5. Unknown input/output fields and duplicate mapping targets fail validation.
6. Transformations cannot mutate source data; corrections create a new immutable output revision.
7. Transform output is schema-validated before it is committed or passed to the next node.
8. Deterministic canonicalization is used for digesting; object key order, decimal representation, timestamp format and Unicode normalization must be specified.
9. Transform failures produce stable error categories and do not partially commit output.
10. A transformation change creates a new version and compatibility review; active instances retain their pinned version.

## 8. Evaluation budgets and denial-of-service resistance

Proposed limits must be configurable by platform policy and fixed for a published workflow version. Define maximum AST nodes/depth, function calls, collection elements, string length, decimal precision/scale, transformation output size and total evaluation cost. Runtime enforces limits even if static validation passed.

Budget exhaustion is a classified non-retryable expression failure unless an explicitly bounded infrastructure retry is safe. The engine must not silently truncate inputs, skip predicates or select a default route because a budget was exceeded. Repeated expensive evaluations should be observable using safe aggregate metrics, without logging sensitive values.

## 9. Errors, publication validation and runtime behavior

Static publication validation checks:
- AST grammar, supported semantic version and canonical digest.
- Type compatibility, required references and namespace permissions.
- Function registry membership and function-version availability.
- Missing/null semantics and gateway branch coverage/ambiguity where statically decidable.
- Transformation input/output schema compatibility and classification flow.
- Resource budgets, maximum nesting and collection limits.
- Prohibited constructs, secret access, dynamic paths and unbounded operations.
- Schema/version compatibility with downstream nodes, subprocess contracts and active-instance pinning.

Runtime checks revalidate process scope, actor/service authority, current node/version, referenced snapshot digest, data availability, evaluator/function version and execution budget. A runtime error never becomes a truthy/falsey fallback implicitly.

Stable error classes (proposed): EXPRESSION_INVALID, EXPRESSION_TYPE_MISMATCH, EXPRESSION_UNKNOWN_VALUE, EXPRESSION_BUDGET_EXCEEDED, EXPRESSION_FUNCTION_UNAVAILABLE, DATA_SCHEMA_MISMATCH, DATA_SCOPE_DENIED, DATA_CLASSIFICATION_DENIED, TRANSFORM_VALIDATION_FAILED and TRANSFORM_CONFLICT. Public responses expose safe codes and correlation IDs, not expression internals or protected values.

## 10. Versioning, replay and change control

Workflow version pins expression-language semantic version, evaluator version, function registry versions, process-data schema versions, transformation versions, canonicalization version and policy references. A change to any semantic contract requires a new workflow version and compatibility assessment.

Replay is an audit/debug operation, not permission to repeat side effects. Expression evaluation may be replayed against an immutable recorded input snapshot. Node side effects require separate idempotency and reconciliation controls. If an old evaluator/function implementation is unavailable, do not substitute current behavior without an approved migration and evidence.

## 11. UX requirements

The designer must show a typed expression builder, field/namespace browser filtered by scope, function registry with versions, inline type/null diagnostics, sensitivity labels, deterministic preview against synthetic fixtures, budget estimates and validation findings. Raw code entry is not offered.

Preview must identify its synthetic fixture and schema/evaluator versions and must not call providers or mutate process data. The UI must distinguish TRUE, FALSE, UNKNOWN, MISSING, NULL and evaluation error. Secret/restricted fields must not appear in autocomplete, preview values, error text or screenshots.

Review/publish screens show AST and schema digests, changed mappings, function versions, classification-flow findings, budget limits, compatibility findings and required approvers. Mobile layouts are review/monitoring-first; complex AST editing is desktop/tablet work with accessible alternatives.

## 12. Proposed acceptance scenarios (not executed)

| ID | Scenario | Expected result |
|---|---|---|
| EXPR-001 | Expression contains JavaScript/eval or unknown AST node | Publication rejected |
| EXPR-002 | Reference targets undeclared variable | Type/contract validation fails |
| EXPR-003 | Client forges tenant/application/actor context | Trusted server context prevails; forged fields ignored/rejected |
| EXPR-004 | Expression reads secret or unauthorized field | Denied without value disclosure |
| EXPR-005 | Comparison receives MISSING | UNKNOWN per semantic contract |
| EXPR-006 | Comparison receives NULL | UNKNOWN per semantic contract |
| EXPR-007 | Boolean AND/OR combines UNKNOWN | Ratified three-valued truth table is followed |
| EXPR-008 | Gateway receives multiple TRUE edges | Ambiguity failure; no arbitrary route |
| EXPR-009 | Gateway receives only UNKNOWN conditions | Explicit default/error route or safe failure |
| EXPR-010 | Decimal calculation exceeds precision/scale | Stable error; no silent rounding unless declared |
| EXPR-011 | Evaluator receives current-time/random/I/O function | Function unavailable; evaluation blocked |
| EXPR-012 | Expression exceeds AST/cost budget | Bounded failure; no truncation or fallback |
| EXPR-013 | Function semantic version changes | Existing instance uses pinned version |
| EXPR-014 | Transformation omits required output | Output rejected; no partial commit |
| EXPR-015 | Transformation narrows classification | Blocked without approved declassification |
| EXPR-016 | Parallel branches write conflicting keys | Explicit reducer/conflict policy; no last-write-wins |
| EXPR-017 | Schema changes after instance start | Instance remains pinned to original schema |
| EXPR-018 | Replay requested with unavailable evaluator version | Blocked or approved compatibility path; no silent substitution |
| EXPR-019 | Error contains restricted field value | Response/log/audit redacts value |
| EXPR-020 | Same canonical input and pinned evaluator are replayed | Same typed result and digest |

## 13. Decisions required

Product, architecture, security and data owners must ratify: expression syntax versus AST-only authoring; exact three-valued truth tables; supported types and decimal semantics; canonicalization and Unicode rules; function registry governance; field-classification taxonomy and declassification authority; schema registry ownership; evaluation budgets; compatibility/replay retention; and whether any advanced collection/date functions are in the first release.

Until ratified, implementation scope must remain conservative: reject unsupported constructs, do not execute arbitrary code and do not infer missing policy.

## 14. Non-actions

Documentation/design only. No evaluator, parser, schema registry, data store, API, migration, worker, provider integration, test, deployment or cloud resource was changed or run. Proposed scenarios are not executed evidence. Business UAT remains HOLD — NOT AUTHORIZED.


## Reference JSON schemas, canonical AST fixtures and test vectors

The concrete illustrative JSON Schema Draft 2020-12 envelopes, process-input contract, AST examples, transformation mapping and 20 language-neutral deterministic vectors are specified in `WORKFLOW-ORCHESTRATION-REFERENCE-SCHEMAS-AST-AND-TEST-VECTORS.md`. They are review fixtures, not ratified API/database schemas or executed tests. Canonicalization/hash profile, schema registry ownership, full recursive AST schema and decimal wire encoding remain open decisions.
