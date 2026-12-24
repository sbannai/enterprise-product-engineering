# FUN-024 — Canonicalization, schema versioning and cross-language conformance

**Status:** Proposed design and reference artefacts; not an approved platform standard, published schema registry or deployed validator.  
**Source baseline:** `main` commit `4697bf7a4718b1d36c211076b4185c5b590fa273`.  
**Source implementation:** `eper/packages/approvals/action-approval-contracts.ts`, `hashActionProposal` and its internal `canonical` function.  
**Decision dependencies:** D-002, D-003, D-005, D-006 and D-026 remain open.  
**Portfolio:** FUN-024 remains supplemental pending D-001.  
**Business UAT:** **HOLD — NOT AUTHORIZED**.

## 1. Purpose and artefacts

This increment adds machine-readable JSON Schema definitions, a provisional registry manifest and hash conformance vectors for the 12 candidate actions.

| Artefact | Purpose | Status |
|---|---|---|
| `schemas/FUN-024-action-proposal.schema.json` | Draft 2020-12 schema for the source-shaped proposal envelope and BA-001–BA-012 payload definitions | Proposed; not registered |
| `schemas/FUN-024-action-schema-registry.proposed.json` | Provisional versioned mapping from BA IDs to payload schema references | Proposed; D-002/D-005 pending |
| `canonicalization/FUN-024-canonicalization-test-vectors.v1.proposed.json` | Input envelopes, canonical UTF-8 representations and expected SHA-256 digests | 22 proposed vectors; v1.2.0-proposed |
| `canonicalization/verify_canonicalization_vectors.py` | Independent standard-library Python reference checker | Added; binary64 integer-token handling corrected; reference-only execution recorded |
| `canonicalization/FUN-024-python-reference-run-20261219.txt` | Captured Python and Node reference runs | 22/22 vector digests matched in both runtimes; 8/8 negative cases passed |
| `FUN-024-CANONICALIZATION-AND-SCHEMA-VERSIONING.md` | Algorithm observations, versioning rules, implementation constraints and conformance gates | This document |

The JSON Schema dialect is Draft 2020-12. The package version `0.1.0-proposed` is a documentation version, not a registry publication or production compatibility commitment.

## 2. Exact source-observed hash behavior

The reviewed source defines `ActionProposalEnvelope` with these fields:

`proposalId`, `proposalVersion`, `tenantId`, `applicationId`, `actionType`, `sideEffectClass`, `targetType`, `targetId`, `requestedBy`, `requesterType`, `payload`, `idempotencyKey`, `createdAt`, `expiresAt`, `correlationId`.

The source `hashActionProposal` constructs a new projection containing exactly those fields, canonicalizes that projection, encodes the result as UTF-8 and calculates SHA-256. `payloadHash` is not part of the hash input. Object insertion order in the original envelope therefore does not affect the digest.

The current internal canonicalizer behaves as follows:

1. `null` becomes the JSON token `null`.
2. Strings and booleans are serialized with JavaScript `JSON.stringify`.
3. Finite numbers are serialized with JavaScript `JSON.stringify`; non-finite numbers are rejected.
4. Arrays preserve element order and recursively canonicalize each element.
5. Plain objects and null-prototype objects are accepted. Their own enumerable string keys are sorted using JavaScript string comparison (`<` / `>`), then keys and values are serialized recursively without optional whitespace.
6. Undefined object properties, unsupported values, non-plain object prototypes and detected cycles are rejected.
7. Strings are not Unicode-normalized. Array order is meaningful. Explicit `null` differs from an absent property.

This is a description of the current source implementation. It is **not** a claim that the code implements RFC 8785/JCS. In particular, key ordering and number/string serialization must be matched to the source runtime's ECMAScript behavior. A cross-language implementation must pass every vector, including UTF-16 key ordering and escaping, before it can be considered compatible.

### 2.1 Hash projection and omissions

The hash projection is deliberately explicit. It binds proposal identity/version, tenant/application scope, action and side-effect class, target identity, requester identity/type, payload, idempotency key, creation/expiry times and correlation ID.

It does not currently bind a schema registry version, canonicalization version, policy version or provider adapter version as separate fields. Do not silently add these fields to the hash projection or assume that changing the hash input is backward compatible with persisted proposal hashes. D-006 must decide how algorithm/version identity is recorded and how historical hashes remain verifiable.

### 2.2 Source validation versus storage constraints

The source envelope validator checks non-empty text, positive safe-integer proposal version, known side-effect class, object payload and parseable timestamps with expiry later than creation. The persistence migration adds column lengths and key constraints. The PostgreSQL store path additionally requires canonical ISO timestamps equivalent to `Date.toISOString()`.

The JSON Schema file captures source-observed and migration-observed limits where they are established. JSON Schema `format: date-time` is not guaranteed to be asserted by every validator; implementations must enable format assertion or perform strict host validation. The cross-field rule `expiresAt > createdAt` also requires semantic validation.

## 3. Schema package design

### 3.1 Envelope schema

The common envelope schema intentionally mirrors the source DTO and does not invent an HTTP route or transport wrapper. It requires the source fields and restricts side-effect class and requester type to the source-defined enumerations.

The companion `ActionProposal` schema adds the source-generated lowercase SHA-256 `payloadHash`. The hash is derived by trusted code and must not be accepted as client authority.

The schema does not add `actionId`, `actionSchemaVersion` or `canonicalizationVersion` to the hashed envelope. The provisional registry selects a payload schema out of band. The BA ID-to-runtime `actionType` mapping remains `PENDING_D-002` until product/domain owners approve the canonical catalogue.

### 3.2 Action-specific payload definitions

The schema bundle contains definitions BA-001 through BA-012. Unknown top-level payload properties are rejected. Conditional structures are represented with JSON Schema `if/then` or `oneOf` where the proposed contract supports it.

Some field allow-lists are not yet known. BA-001 customer `fieldPatch`, BA-008 export `filterDefinition`, BA-011 generic action `payload`, and BA-012 report `filters` are deliberately fail-closed placeholders (`not: {}`). They cannot validate any value until the owning domain approves and replaces them with a bounded, explicit schema. This prevents a draft schema from accidentally authorizing arbitrary fields, queries or generic external operations.

The schema file is not a complete substitute for host policy. It cannot establish target existence, tenant/application membership, consent validity, current state, approver eligibility, concurrency, amount limits, retention, provider idempotency or authoritative outcome. These remain semantic and authorization checks.

### 3.3 Registry proposal

The registry manifest uses `0.1.0-proposed` as a draft package version and references the payload definitions. All BA IDs are candidates. No runtime `actionType` binding is asserted. The manifest is not registered in an API gateway, schema registry, package registry or deployment.

Before adoption, the owner-approved registry must define:
- Canonical action ID and exact runtime `actionType` for each action.
- Immutable schema identifier and version, owner, lifecycle state and effective date.
- Compatibility/deprecation policy and allowed additive changes.
- Action-specific field allow-lists, enum sources, limits, nullability and semantics.
- How an existing proposal records the exact schema identity used when created and approved.
- How the exact schema and hash profile remain resolvable for audit and historical verification.

## 4. Canonicalization conformance vectors

The vector file includes 22 source-shaped envelopes and expected canonical byte strings and SHA-256 digests:
- V001 baseline source test fixture.
- V002 object-key insertion order variation; must equal V001.
- V003 target identity change; digest must differ.
- V004 array order change; digest must differ.
- V005 explicit null; digest must differ from omitted property.
- V006 JSON string escaping.
- V007 UTF-16 code-unit key ordering, including an astral-plane key.
- V008 no Unicode normalization.
- V009–V018 zero, negative zero, fractional values, exponent-format thresholds, safe integer and shortest-roundtrip decimal cases.
- V019 unsafe integer-token rounding to binary64.
- V020 adjacent binary64 fractional value.
- V021 subnormal underflow to zero.
- V022 maximum finite binary64 value.

The vectors are proposed reference vectors. V001–V008 preserve the source-shaped behavior; V009–V022 add numeric boundary coverage. The 22 records were checked in isolated Python and Node reference processes, but this is not a test of the EPER application module, repository CI or production runtime.

A conforming implementation must:
1. Produce byte-for-byte identical canonical UTF-8 output for each input.
2. Produce the exact SHA-256 digest shown for each vector.
3. Preserve the equal digest for V001/V002.
4. Reject unsupported input values consistently (undefined, non-finite numbers, cycles and unsupported prototypes in the source runtime).
5. Avoid silently normalizing Unicode, reordering arrays, coercing types, dropping nulls or changing timestamp strings.
6. Demonstrate equivalent behavior in at least two independently implemented language runtimes before any cross-language compatibility claim.

Duplicate JSON object keys require special ingress handling. Once ordinary JSON parsing has collapsed duplicate keys, the source canonicalizer cannot recover that ambiguity. Any transport parser that accepts raw JSON must reject duplicate object member names before converting the request to an object.

## 5. Versioning and compatibility rules — proposed

| Versioned item | Proposed rule | Current status |
|---|---|---|
| Schema dialect | JSON Schema Draft 2020-12 | Declared in draft files |
| Schema package | Semantic version, immutable once published | `0.1.0-proposed`; not registered |
| Per-action schema | Independently versioned immutable identifier | Not assigned; D-005 open |
| Registry mapping | Versioned BA ID to runtime actionType and schema ref | Unmapped; D-002/D-005 open |
| Hash profile | Explicit identifier for canonicalization and hash projection | Source behavior observed; formal version not persisted |
| Proposal hash | SHA-256 of the explicit source projection | Current source behavior |
| Breaking schema change | New major schema version; existing proposal remains pinned to prior version | Policy not approved |
| Additive change | Minor only when old validators and hash semantics remain compatible | Policy not approved |
| Documentation-only correction | Patch version only when semantics and bytes consumed by validators are unchanged | Policy not approved |

Do not reinterpret an existing proposal under a newer schema. The schema version used for validation must be immutable for that proposal's lifecycle. A material change to target, action, payload, recipient, amount, purpose or scope requires a new proposal version and fresh approval under the approved policy.

The current source DTO does not persist a schema version or hash-profile version as separate columns. Adding persistence fields, modifying hash projection or migrating existing records is outside this documentation increment and requires separate architecture, migration and implementation approval.

## 6. Required validation pipeline

A future host validator should execute in this order:

1. Parse raw request bytes with duplicate-key detection and strict JSON parsing.
2. Authenticate the caller and derive trusted tenant/application/actor context outside the body.
3. Resolve the approved registry entry for the action and schema version; fail closed if absent, disabled or incompatible.
4. Validate the source-shaped envelope and action-specific payload against the exact pinned JSON Schema.
5. Apply semantic checks not expressible in JSON Schema: target scope/existence, expected version, timestamp ordering/canonical form, action policy, consent, limits, classification and purpose.
6. Construct the exact source-defined hash projection; never include caller-supplied `payloadHash`.
7. Canonicalize and hash using the approved, versioned profile; compare any persisted digest on retrieval.
8. Bind approval to exact proposal ID/version/hash/scope and policy version.
9. Revalidate authorization, target state, consent, policy and independent controls at execution time.
10. Record schema/hash profile identity, decision and evidence in the approved audit model once owner decisions define the persistence contract.

Unavailable schema registry, policy, target resolver, consent evaluator or mandatory audit path must fail closed. A successful JSON Schema validation is not an authorization decision and does not authorize dispatch.

## 7. Required conformance and negative tests

| Test family | Minimum cases | Expected result |
|---|---|---|
| Envelope schema | Missing fields, unknown envelope property, invalid side-effect class, invalid actor type, malformed digest | Reject |
| Action payload schema | Each BA-001–BA-012 positive and negative fixtures after owner schemas are approved | Match exact pinned schema |
| Conditional fields | Update without customer reference; owner and queue both/none; template/digest ambiguity; content version/digest ambiguity; refund/credit missing amount/currency | Reject |
| Fail-closed placeholders | BA-001 fieldPatch, BA-008 filterDefinition, BA-011 payload and BA-012 filters before owner allow-lists exist | Reject every payload |
| Canonicalization | V001–V022 exact canonical bytes and hashes | Exact match |
| Mutation binding | Change target, scope, action, requester, payload, idempotency key or timestamp | Digest changes |
| Input rejection | Undefined, NaN, Infinity, cycles, Date/class instances, sparse/unsupported arrays | Reject before hashing |
| Unicode | UTF-16 key ordering, decomposed/precomposed values, escaping | Exact source behavior |
| Duplicate keys | Duplicate member names in raw JSON | Reject before ordinary object parsing |
| Cross-version | Old proposal retrieved after registry update | Validate using pinned historical schema/hash profile; never silently upgrade |
| Approval binding | Proposal version/hash/schema identity mismatch | Deny execution |
| Storage round-trip | JSONB parse, timestamp conversion, stored hash verification | Exact hash re-verification or fail closed |

All proposed control IDs added in this increment remain `NOT_EXECUTED`. The vectors are not a substitute for executed cross-language conformance tests.

## 8. Decisions still required

| Decision | Owner group | Required disposition |
|---|---|---|
| D-002 — canonical action catalogue | Product/domain | Approve BA IDs, runtime actionType bindings, side-effect class and lifecycle |
| D-003 — target and field semantics | Domain/data | Approve target identity, field allow-lists, enums, bounds, concurrency and null semantics |
| D-005 — schema registry/versioning | Platform/API architecture | Select registry, immutable identifiers, compatibility and deprecation policy |
| D-006 — canonicalization/digest | Platform/security architecture | Decide whether to retain/version the source algorithm or adopt a standard; approve hash projection, encoding, vectors, migration/compatibility and version persistence |
| D-026 — data classification | Privacy/security/data | Approve enterprise taxonomy and per-field mapping |

No decision is made by this document. The source-observed algorithm is documented to preserve present behavior, not to prevent the accountable owners from selecting a future standard through a versioned migration plan.

## 9. Non-actions and explicit status

- No source/runtime canonicalizer was changed.
- No JSON Schema validator, schema registry, API route, OpenAPI document or runtime action mapping was implemented.
- No database columns, migrations, migration ledger or stored proposal hashes were changed.
- No provider, credential, network, worker, queue, deployment or cloud resource was changed.
- No EPER runtime or production implementation was changed. The independent Python reference checker was executed against reconstructed vector records and source-generated expected digests; see the Python reference run evidence. This is not a repository CI or production acceptance result.
- No schema, privacy, security or domain owner approval is implied.
- BA-001–BA-012 remain candidate actions. D-002/D-003/D-005/D-006/D-026 remain open.
- Business UAT remains **HOLD — NOT AUTHORIZED**.


## 10. Independent Python reference implementation — executed

The checked-in standard-library checker is `canonicalization/verify_canonicalization_vectors.py`. It implements JavaScript UTF-16 code-unit key ordering, source-compatible compact JSON serialization for the committed vector domain, UTF-8 encoding and SHA-256. The source-generated digest values provide the independent-language oracle; the checker also compares canonical text against the vector artefact's canonicalUtf8 values.

**Executed reference result (Python 3.13.5):**
- V001–V022: all 22 canonical UTF-8 strings and SHA-256 digests matched in the reconstructed fixture. Node v22.16.0 independently matched the same 22 values using ECMAScript JSON.stringify and SHA-256.
- Negative cases: all eight passed — unsupported value, NaN, positive infinity, negative infinity, tuple, set, cyclic array and cyclic object.
- Process exit status: `0`.

Run from this directory:

```bash
python3 canonicalization/verify_canonicalization_vectors.py
```

The checker reads the sibling vector file by default. It is dependency-free and does not import EPER application modules. This is independent-language reference evidence, not an EPER runtime test, CI run, production acceptance or proof of full ECMAScript number-format compatibility for every possible binary64 value. The numeric vectors now cover zero/negative zero, fractions, exponent-format boundaries, maximum safe integer, unsafe-integer binary64 rounding, subnormal underflow and maximum finite binary64. They do not prove every possible binary64 edge case; further property-based and differential testing remains appropriate.


## 11. Numeric serialization and binary64 edge vectors

The proposed vector set is now `1.2.0-proposed`, with V009–V022 extending the original eight vectors to 22 total.

| Numeric boundary | Expected ECMAScript behavior |
|---|---|
| Positive and negative zero | Both serialize as `0` |
| (1.5) | Shortest decimal `1.5` |
| (10^{-6}) / (10^{-7}) | Fixed notation at (10^{-6}); exponent notation below it |
| (10^{20}) / (10^{21}) | Fixed notation at (10^{20}); exponent notation at (10^{21}) |
| Maximum safe integer | Preserve `9007199254740991` |
| Unsafe integer token | JSON token `9007199254740993` rounds to binary64 `9007199254740992` |
| Adjacent binary64 fraction | Preserve shortest round-trip `1.0000000000000002` |
| Subnormal underflow | JSON token `1e-324` becomes positive zero |
| Maximum finite binary64 | Preserve `1.7976931348623157e+308` |

The Python checker now converts Python integer tokens through binary64 before formatting, matching JavaScript's number model instead of rejecting values above the safe-integer boundary. It rejects values that overflow to non-finite binary64. The new vectors were checked against ECMAScript `JSON.stringify` and SHA-256 in Node v22.16.0; all 22 vectors matched. The Python reference checker also matched all 22 vectors and its eight unsupported/cyclic/non-finite negative cases.

**Execution boundary:** tests ran in isolated local reference processes against a reconstructed fixture matching the proposed committed vector records. They are not an EPER runtime test, repository CI result, owner approval, or production acceptance. The numeric suite is deliberately not described as exhaustive over all binary64 values.


## 12. Deterministic IEEE-754 binary64 differential verification

A deterministic differential harness is checked in at `canonicalization/verify_binary64_differential.py`. It imports the sibling Python reference serializer, constructs exact IEEE-754 binary64 values from 64-bit patterns, and asks Node.js to serialize the same bit patterns using ECMAScript `JSON.stringify`. Values are passed by their raw 64-bit representation, avoiding decimal text as an intermediate that could alter the value under test.

**Defect found and corrected:** the initial 100,000-random-value exploratory run found mismatches for large integer-valued floating-point numbers. The Python implementation had expanded such values to their exact integer value, whereas ECMAScript emits the shortest decimal representation that round-trips to the same binary64 value. The formatter was corrected to retain Python's shortest-round-trip representation and apply ECMAScript's fixed/exponent notation thresholds. Python integer tokens are still first rounded through binary64 to model JavaScript JSON number parsing.

**Post-fix reference result:**
- Python: 3.13.5.
- JavaScript: Node.js v22.16.0.
- Deterministic seed: `20261219`.
- Curated edge patterns: 14.
- Seeded random finite binary64 patterns: 1,000,000.
- Total compared: 1,000,014.
- Exact numeric serialization matches: 1,000,014/1,000,014.
- Existing proposed canonicalization vectors: 22/22 canonical strings and SHA-256 digests still match.

Run from this directory:

```bash
python3 canonicalization/verify_binary64_differential.py 1000000
python3 canonicalization/verify_canonicalization_vectors.py
```

The harness excludes NaN and infinities from the finite-number corpus; the existing negative cases separately verify their rejection. It is deterministic for the recorded seed and reports up to 20 mismatches before failing.

**Evidence boundary:** the differential was executed in isolated local reference processes using the source-aligned Python serializer logic and the checked-in harness logic. It is not an EPER application/runtime test, repository CI run, production acceptance, owner approval, or exhaustive enumeration of all finite binary64 values. The corpus is broad randomized differential evidence, not a formal proof.


## 13. Complete nested JSON differential reference verification

A second differential harness, `canonicalization/verify_nested_json_differential.py`, compares the complete recursive Python `canonical()` output with a Node.js ECMAScript reference model. Numeric values are transported as raw IEEE-754 binary64 bit-pattern markers and reconstructed with `Buffer.readDoubleBE` in Node, so the two runtimes receive the same binary64 values rather than independently parsing a decimal approximation. The harness is deterministic (seed `20261219`) and defaults to 25,000 generated nested documents in addition to five curated structures.

Coverage includes nested plain objects and arrays, null, booleans, mixed numeric values, escaped strings and keys, control characters, U+2028, non-ASCII and supplementary-plane keys, combining sequences, UTF-16 code-unit key ordering, and preservation of array order. No Unicode normalization is performed. The Node reference sorts keys using JavaScript's default string ordering and serializes primitives using `JSON.stringify`.

**Reference result (Python 3.13.5; Node.js v22.16.0):**
- Curated nested structures: 5.
- Seeded generated nested documents: 25,000.
- Total complete canonical documents compared: 25,005.
- Exact complete canonical-string matches: 25,005/25,005.
- Seed: `20261219`.

The local run used an isolated source-aligned copy of the harness logic and the canonicalizer logic; it was not executed from a clean Git checkout. The committed harness was reviewed and its record parsing was corrected to split only on LF, because Python's `str.splitlines()` also treats U+2028 inside a JSON string as a line boundary. The recorded result is reference-only and does not establish repository CI, EPER runtime conformance, production acceptance, owner approval or exhaustive correctness for all JSON values. FA-274–FA-277 capture the associated proposed controls and reference-only evidence.

Run from this directory:

```bash
python3 canonicalization/verify_nested_json_differential.py 25000
```


## Unsupported-value and malformed-input rejection parity

| Item | Evidence |
|---|---|
| Differential harness | canonicalization/verify_negative_parity.py; Python standard library plus Node.js |
| Captured run | canonicalization/FUN-024-negative-parity-run-20261219.txt |
| Runtimes | Python 3.13.5; Node.js v22.16.0 |
| Corpus | 26 paired cases: 18 semantic canonicalization cases and seven malformed JSON strings |
| Result | 26/26 Python/ECMAScript acceptance decisions matched; unsupported values, cycles, non-plain objects and malformed JSON rejected; a shared but acyclic reference accepted by both |
| Scope | Isolated source-aligned reference run only; not a clean-checkout run, EPER runtime test, repository CI, production acceptance, owner approval or business UAT |

Semantic cases cover undefined-like values, functions, symbols, BigInt, NaN and positive/negative infinity, unsupported nested members, Date/Map/Set/class/custom-prototype objects, cyclic arrays and objects, and a shared non-cyclic child reference. The malformed-input set covers truncated JSON, trailing commas, unquoted keys, invalid escapes, trailing data, invalid array separators and non-standard NaN tokens. Python parsing explicitly rejects non-standard constants so it does not inherit Python's permissive default handling of NaN/Infinity. The Python equivalents model unsupported JavaScript value categories; they are not claimed to be identical runtime types.

The source canonicalizer's plain-object rule is mirrored: only ordinary objects and null-prototype objects are accepted. The reference test confirms rejection parity for representative host objects; it does not prove exhaustive coverage of proxies, getters, symbols on objects, sparse arrays or all exotic ECMAScript objects. No runtime implementation or policy was changed. FA-278–FA-282 remain PROPOSED in the control catalogue; acceptance traceability records reference-only execution, not product acceptance.


### Negative-parity follow-up — two source-level divergences found

The expanded corpus supersedes the earlier 26/26 reference result. With two additional JavaScript-only edge cases, the current source-aligned comparison is 26/28 matching decisions. Two cases expose fail-open behaviour in the source canonicalizer:

1. Symbol-keyed own property: Object.entries() omits symbol-keyed properties. A plain object with an ordinary property plus an enumerable Symbol-keyed property is accepted and the symbol-keyed data is silently omitted from the canonical string. The Python analogue (a non-string dictionary key) is rejected.
2. Sparse array hole: Array.prototype.map() skips missing array indices and join() elides the holes. A one-element sparse array is accepted and canonicalizes to [], collapsing it with an actually empty array. The Python analogue for a missing/unsupported element is rejected.

These are not successful parity cases. They are recorded as EXECUTED_FAIL_REFERENCE_ONLY in FA-283 and FA-284. They can cause hidden data omission or canonical-value collisions and must be resolved at the source-contract level before this canonicalization profile is treated as safe for arbitrary in-memory JavaScript values. A candidate fail-closed implementation should explicitly inspect own keys (including symbols) and verify every array index is present before recursion; this is a recommendation, not an implemented patch. Runtime changes remain outside this documentation/test increment.
