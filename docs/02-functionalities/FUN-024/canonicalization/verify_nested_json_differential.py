#!/usr/bin/env python3
"""Differentially compare the complete Python canonicalizer with an ECMAScript model.

Requires Python 3.11+ and Node.js. Standard library only.
Run: python3 verify_nested_json_differential.py [case_count]
Numbers travel as raw binary64 hex markers so both runtimes receive identical bits.
"""
from __future__ import annotations

import importlib.util
import json
import random
import struct
import subprocess
import sys
from pathlib import Path
from typing import Any

CHECKER_PATH = Path(__file__).with_name("verify_canonicalization_vectors.py")
SEED = 20261219
DEFAULT_CASES = 25_000
NUMBER_MARKER = "__eper_binary64_bits__"
KEYS = (
    "a", "z", "A", "0", "10", "é", "e\u0301", "中", "😀", "𐀀",
    "􏿿", "\u2028", "slash/key", "quote\"key", "line\nkey", "tab\tkey",
    "nul\u0000key", "minus-key", "under_score", "dot.key",
)
STRINGS = (
    "", "plain", "quote: \"", "backslash: \\", "line\nfeed", "tab\t",
    "control:\u0001", "é", "e\u0301", "中", "😀", "𐀀", "\u2028",
    "https://example.test/a?x=1&y=2", "zero\u0000width",
)
NODE_PROGRAM = r"""
const fs = require('node:fs');
function revive(value) {
  if (Array.isArray(value)) return value.map(revive);
  if (value && typeof value === 'object') {
    const keys = Object.keys(value);
    if (keys.length === 1 && keys[0] === '__eper_binary64_bits__') {
      return Buffer.from(value[keys[0]], 'hex').readDoubleBE(0);
    }
    const out = Object.create(null);
    for (const key of keys) out[key] = revive(value[key]);
    return out;
  }
  return value;
}
function canonical(value, active = new Set()) {
  if (value === null) return 'null';
  if (typeof value === 'string' || typeof value === 'boolean') return JSON.stringify(value);
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new TypeError('non-finite');
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    if (active.has(value)) throw new TypeError('cycle');
    active.add(value);
    try { return '[' + value.map(v => canonical(v, active)).join(',') + ']'; }
    finally { active.delete(value); }
  }
  if (value && typeof value === 'object') {
    if (active.has(value)) throw new TypeError('cycle');
    active.add(value);
    try {
      return '{' + Object.keys(value).sort().map(k =>
        JSON.stringify(k) + ':' + canonical(value[k], active)
      ).join(',') + '}';
    } finally { active.delete(value); }
  }
  throw new TypeError('unsupported');
}
for (const line of fs.readFileSync(0, 'utf8').split('\n')) {
  if (!line) continue;
  try { process.stdout.write(canonical(revive(JSON.parse(line))) + '\n'); }
  catch (error) { process.stdout.write('ERROR:' + error.name + '\n'); }
}
"""


def load_checker():
    spec = importlib.util.spec_from_file_location("eper_canonical_nested", CHECKER_PATH)
    if spec is None or spec.loader is None:
        raise RuntimeError("cannot load sibling canonicalization checker")
    module = importlib.util.module_from_spec(spec)
    sys.modules[spec.name] = module
    spec.loader.exec_module(module)
    return module


def number_from_bits(bits: int) -> float:
    return struct.unpack(">d", bits.to_bytes(8, "big"))[0]


def marker(bits: int) -> dict[str, str]:
    return {NUMBER_MARKER: f"{bits:016x}"}


def make_rng_value(rng: random.Random, depth: int) -> Any:
    choice = rng.randrange(7 if depth > 0 else 4)
    if choice == 0:
        return None
    if choice == 1:
        return bool(rng.getrandbits(1))
    if choice == 2:
        return rng.choice(STRINGS)
    if choice == 3:
        while True:
            bits = rng.getrandbits(64)
            if ((bits >> 52) & 0x7FF) != 0x7FF:
                return marker(bits)
    if choice == 4:
        return [make_rng_value(rng, depth - 1) for _ in range(rng.randrange(5))]
    if choice == 5:
        keys = rng.sample(KEYS, rng.randrange(1, min(8, len(KEYS)) + 1))
        return {key: make_rng_value(rng, depth - 1) for key in keys}
    return {"nested": [make_rng_value(rng, depth - 1), {"leaf": make_rng_value(rng, depth - 1)}]}


def materialize(value: Any) -> Any:
    if isinstance(value, list):
        return [materialize(item) for item in value]
    if isinstance(value, dict):
        if set(value) == {NUMBER_MARKER}:
            return number_from_bits(int(value[NUMBER_MARKER], 16))
        return {key: materialize(item) for key, item in value.items()}
    return value


def main() -> int:
    cases = int(sys.argv[1]) if len(sys.argv) > 1 else DEFAULT_CASES
    if cases < 0:
        print("ERROR: case_count must be non-negative", file=sys.stderr)
        return 2
    try:
        checker = load_checker()
        node_version = subprocess.run(["node", "--version"], text=True, capture_output=True, check=True).stdout.strip()
    except (OSError, subprocess.CalledProcessError, RuntimeError) as exc:
        print(f"ERROR: checker or Node.js unavailable: {exc}", file=sys.stderr)
        return 2

    rng = random.Random(SEED)
    curated = [
        {"unicode_keys": {"😀": 1, "𐀀": 2, "é": 3, "e\u0301": 4, "􏿿": 5}},
        {"mixed": [None, True, False, "x\n\t", marker(0x8000000000000000), {"n": marker(0x43E0000000000000)}]},
        {"numeric_edges": [marker(bits) for bits in (
            0x0000000000000000, 0x8000000000000000, 0x0000000000000001,
            0x000FFFFFFFFFFFFF, 0x0010000000000000, 0x7FEFFFFFFFFFFFFF,
            0x3FF0000000000001, 0x43E0000000000000, 0x3EB0C6F7A0B5ED8D,
        )]},
        {"escaped_keys": {"quote\"key": 1, "line\nkey": 2, "tab\tkey": 3, "nul\u0000key": 4}},
        {"array_order": [1, 2, 3, {"b": 2, "a": 1}, [None, "tail"]]},
    ]
    documents = curated + [make_rng_value(rng, 5) for _ in range(cases)]
    wire = "".join(json.dumps(doc, ensure_ascii=False, separators=(",", ":")) + "\n" for doc in documents)
    try:
        result = subprocess.run(["node", "-e", NODE_PROGRAM], input=wire, text=True, capture_output=True, check=True)
    except (OSError, subprocess.CalledProcessError) as exc:
        print(f"ERROR: Node differential process failed: {exc}", file=sys.stderr)
        return 2
    node_lines = result.stdout.split("\n")[:-1]
    if len(node_lines) != len(documents):
        print(f"ERROR: Node output count {len(node_lines)} != input count {len(documents)}", file=sys.stderr)
        return 2

    mismatches = []
    for index, (document, actual) in enumerate(zip(documents, node_lines)):
        expected = checker.canonical(materialize(document))
        if expected != actual:
            mismatches.append((index, json.dumps(document, ensure_ascii=False), expected, actual))
            if len(mismatches) >= 20:
                break

    print(f"Python runtime: {sys.version.split()[0]}")
    print(f"JavaScript runtime: {node_version}")
    print(f"Seed: {SEED}")
    print(f"Curated nested structures: {len(curated)}")
    print(f"Seeded randomized nested JSON structures: {cases:,}")
    print(f"Total complete canonical documents compared: {len(documents):,}")
    print("Coverage: nested objects/arrays, null, booleans, strings/escaping, Unicode keys, UTF-16 key order, array order, mixed binary64 values")
    if mismatches:
        print(f"FAIL: {len(mismatches)} or more mismatches (first {len(mismatches)} shown)")
        for index, source, expected, actual in mismatches:
            print(f"CASE {index}\nINPUT {source}\nPYTHON {expected}\nNODE {actual}")
        return 1
    print(f"PASS: {len(documents):,}/{len(documents):,} complete canonical documents match Node.js.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
