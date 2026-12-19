#!/usr/bin/env python3
"""Verify EPER FUN-024 source-observed canonical JSON and SHA-256 vectors.

Standard library only. Run from any directory:
  python3 verify_canonicalization_vectors.py [path/to/vector-file.json]

This is a reference conformance checker, not an EPER runtime validator.
It intentionally models the reviewed JavaScript source behavior.
"""
from __future__ import annotations

import hashlib
import json
import math
import sys
from pathlib import Path
from typing import Any


def _js_string_order(value: str) -> bytes:
    """Sort like JavaScript UTF-16 code-unit comparison, not Unicode code points."""
    return value.encode("utf-16-be", errors="surrogatepass")


def _js_number(value: int | float) -> str:
    """Serialize finite Python numbers for the vector domain using JS-like notation."""
    if isinstance(value, bool):
        raise TypeError("boolean is not a number here")
    if isinstance(value, int):
        # JavaScript parses every JSON number as an IEEE-754 binary64 Number.
        # Python preserves arbitrary-size integer tokens, so round through binary64
        # before formatting to reproduce the source runtime's numeric semantics.
        try:
            value = float(value)
        except OverflowError as exc:
            raise ValueError("number overflows JavaScript binary64") from exc
        if not math.isfinite(value):
            raise ValueError("number overflows JavaScript binary64")
        if value == 0:
            return "0"
        if value.is_integer() and abs(value) < 1e21:
            return str(int(value))
    if not math.isfinite(value):
        raise ValueError("non-finite number")
    if value == 0:
        return "0"
    if value.is_integer() and abs(value) < 1e21:
        return str(int(value))
    # Python and ECMAScript both use shortest-round-trip representations, but
    # choose different exponent thresholds. Normalize Python's exponent form to
    # ECMAScript's JSON.stringify thresholds for finite binary64 values.
    raw = repr(value).lower()
    if "e" not in raw:
        return raw[:-2] if raw.endswith(".0") else raw
    mantissa, exponent_text = raw.split("e", 1)
    exponent = int(exponent_text)
    sign = ""
    if mantissa.startswith("-"):
        sign, mantissa = "-", mantissa[1:]
    digits = mantissa.replace(".", "")
    decimal_at = (mantissa.find(".") if "." in mantissa else len(mantissa)) + exponent
    if -6 <= exponent and decimal_at > 0 and decimal_at <= 21:
        if decimal_at >= len(digits):
            return sign + digits + ("0" * (decimal_at - len(digits)))
        if decimal_at > 0:
            return sign + digits[:decimal_at] + "." + digits[decimal_at:]
    if -6 <= exponent < 0 and decimal_at <= 0:
        return sign + "0." + ("0" * (-decimal_at)) + digits
    exp_sign = "+" if exponent >= 0 else ""
    return sign + mantissa + "e" + exp_sign + str(exponent)


def canonical(value: Any, active: set[int] | None = None) -> str:
    """Match the source canonical(value) behavior for JSON-compatible values."""
    if active is None:
        active = set()
    if value is None:
        return "null"
    if isinstance(value, bool):
        return "true" if value else "false"
    if isinstance(value, str):
        return json.dumps(value, ensure_ascii=False, separators=(",", ":"))
    if isinstance(value, (int, float)):
        return _js_number(value)
    if isinstance(value, list):
        identity = id(value)
        if identity in active:
            raise ValueError("cyclic array")
        active.add(identity)
        try:
            return "[" + ",".join(canonical(item, active) for item in value) + "]"
        finally:
            active.remove(identity)
    if isinstance(value, dict):
        identity = id(value)
        if identity in active:
            raise ValueError("cyclic object")
        if type(value) is not dict:
            raise TypeError("only plain dictionaries are supported")
        if not all(isinstance(key, str) for key in value):
            raise TypeError("object keys must be strings")
        active.add(identity)
        try:
            keys = sorted(value.keys(), key=_js_string_order)
            return "{" + ",".join(
                json.dumps(key, ensure_ascii=False, separators=(",", ":"))
                + ":"
                + canonical(value[key], active)
                for key in keys
            ) + "}"
        finally:
            active.remove(identity)
    raise TypeError(f"unsupported value: {type(value).__name__}")


def verify(vector_path: Path) -> int:
    document = json.loads(vector_path.read_text(encoding="utf-8"))
    vectors = document.get("vectors")
    if not isinstance(vectors, list) or not vectors:
        raise ValueError("vector file must contain a non-empty 'vectors' array")

    failures: list[str] = []
    for vector in vectors:
        vector_id = vector["id"]
        actual_canonical = canonical(vector["inputEnvelope"])
        actual_hash = hashlib.sha256(actual_canonical.encode("utf-8")).hexdigest()
        expected_canonical = vector["canonicalUtf8"]
        expected_hash = vector["sha256"]
        canonical_ok = actual_canonical == expected_canonical
        hash_ok = actual_hash == expected_hash
        print(
            f"{'PASS' if canonical_ok and hash_ok else 'FAIL'} {vector_id}"
            f" canonical={'match' if canonical_ok else 'MISMATCH'}"
            f" sha256={'match' if hash_ok else 'MISMATCH'}"
        )
        if not canonical_ok or not hash_ok:
            failures.append(vector_id)

    # Negative behavior parity with the source canonicalizer.
    negative_cases: list[tuple[str, Any]] = [
        ("undefined-like sentinel", object()),
        ("non-finite NaN", float("nan")),
        ("positive infinity", float("inf")),
        ("negative infinity", float("-inf")),
        ("tuple is not a JSON array", ("x",)),
        ("set is unsupported", {"x"}),
    ]
    for label, value in negative_cases:
        try:
            canonical(value)
        except (TypeError, ValueError):
            print(f"PASS reject {label}")
        else:
            print(f"FAIL reject {label}")
            failures.append("negative:" + label)

    cyclic_list: list[Any] = []
    cyclic_list.append(cyclic_list)
    cyclic_object: dict[str, Any] = {}
    cyclic_object["self"] = cyclic_object
    for label, value in (("cyclic array", cyclic_list), ("cyclic object", cyclic_object)):
        try:
            canonical(value)
        except (TypeError, ValueError):
            print(f"PASS reject {label}")
        else:
            print(f"FAIL reject {label}")
            failures.append("negative:" + label)

    if failures:
        print(f"\nFAILED: {len(failures)} mismatch(es) across {len(vectors)} vectors.")
        return 1
    print(f"\nPASS: {len(vectors)} canonicalization vectors and 8 negative cases.")
    return 0


def main() -> int:
    default = Path(__file__).with_name(
        "FUN-024-canonicalization-test-vectors.v1.proposed.json"
    )
    vector_path = Path(sys.argv[1]) if len(sys.argv) > 1 else default
    if not vector_path.is_file():
        print(f"ERROR: vector file not found: {vector_path}", file=sys.stderr)
        return 2
    return verify(vector_path)


if __name__ == "__main__":
    raise SystemExit(main())
