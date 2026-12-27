#!/usr/bin/env python3
"""Differentially test the Python number serializer against Node JSON.stringify.

Requires Python 3.11+ and Node.js. No third-party dependencies.
Run from any directory:
  python3 verify_binary64_differential.py [random_case_count]

The deterministic corpus is constructed from raw IEEE-754 binary64 bit patterns,
so both runtimes receive exactly the same floating-point values.
"""
from __future__ import annotations

import importlib.util
import random
import struct
import subprocess
import sys
from pathlib import Path

CHECKER_PATH = Path(__file__).with_name("verify_canonicalization_vectors.py")
SEED = 20261219
DEFAULT_RANDOM_CASES = 100_000
CURATED_BITS = (
    0x0000000000000000,  # +0
    0x8000000000000000,  # -0
    0x0000000000000001,  # minimum positive subnormal
    0x000FFFFFFFFFFFFF,  # maximum subnormal
    0x0010000000000000,  # minimum normal
    0x7FEFFFFFFFFFFFFF,  # maximum finite
    0x3FF0000000000000,  # 1.0
    0x3FF0000000000001,  # next representable value above 1.0
    0x3FEFFFFFFFFFFFFF,  # next representable value below 1.0
    0x4340000000000000,  # 2**53
    0x43E0000000000000,  # 2**63
    0x444B1AE4D6E2EF50,  # large integer-valued float
    0x3EB0C6F7A0B5ED8D,  # fractional decimal
    0x3E7AD7F29ABCAF48,  # small fractional decimal
)
NODE_PROGRAM = r"""
const fs = require('node:fs');
const input = fs.readFileSync(0, 'utf8').trim().split(/\s+/);
for (const hex of input) {
  const value = Buffer.from(hex, 'hex').readDoubleBE(0);
  process.stdout.write(JSON.stringify(value) + '\n');
}
"""


def load_checker():
    if not CHECKER_PATH.is_file():
        raise FileNotFoundError(f"missing sibling checker: {CHECKER_PATH}")
    spec = importlib.util.spec_from_file_location("eper_canonical", CHECKER_PATH)
    if spec is None or spec.loader is None:
        raise RuntimeError("could not load canonicalization checker")
    module = importlib.util.module_from_spec(spec)
    sys.modules[spec.name] = module
    spec.loader.exec_module(module)
    return module


def main() -> int:
    random_cases = int(sys.argv[1]) if len(sys.argv) > 1 else DEFAULT_RANDOM_CASES
    if random_cases < 0:
        print("ERROR: random_case_count must be non-negative", file=sys.stderr)
        return 2
    try:
        checker = load_checker()
        node_version = subprocess.run(
            ["node", "--version"], text=True, capture_output=True, check=True
        ).stdout.strip()
    except (OSError, subprocess.CalledProcessError, RuntimeError) as exc:
        print(f"ERROR: Python checker or Node.js unavailable: {exc}", file=sys.stderr)
        return 2

    rng = random.Random(SEED)
    bit_patterns = list(CURATED_BITS)
    while len(bit_patterns) < len(CURATED_BITS) + random_cases:
        candidate = rng.getrandbits(64)
        exponent = (candidate >> 52) & 0x7FF
        if exponent != 0x7FF:  # exclude NaN and infinities
            bit_patterns.append(candidate)

    input_text = "".join(f"{bits:016x}\n" for bits in bit_patterns)
    try:
        result = subprocess.run(
            ["node", "-e", NODE_PROGRAM],
            input=input_text,
            text=True,
            capture_output=True,
            check=True,
        )
    except (OSError, subprocess.CalledProcessError) as exc:
        print(f"ERROR: Node differential process failed: {exc}", file=sys.stderr)
        return 2

    node_values = result.stdout.splitlines()
    if len(node_values) != len(bit_patterns):
        print(
            f"ERROR: Node output count {len(node_values)} != input count {len(bit_patterns)}",
            file=sys.stderr,
        )
        return 2

    mismatches = []
    for index, bits in enumerate(bit_patterns):
        value = struct.unpack(">d", bits.to_bytes(8, "big"))[0]
        python_text = checker._js_number(value)
        javascript_text = node_values[index]
        if python_text != javascript_text:
            mismatches.append(
                (index, f"{bits:016x}", repr(value), python_text, javascript_text)
            )
            if len(mismatches) >= 20:
                break

    print(f"Python runtime: {sys.version.split()[0]}")
    print(f"JavaScript runtime: {node_version}")
    print(f"Seed: {SEED}")
    print(f"Curated boundary values: {len(CURATED_BITS)}")
    print(f"Seeded random finite bit patterns: {random_cases:,}")
    print(f"Total finite binary64 values compared: {len(bit_patterns):,}")
    if mismatches:
        print(f"FAIL: mismatches found (first {len(mismatches)} shown)")
        for mismatch in mismatches:
            print(" | ".join(map(str, mismatch)))
        return 1
    print(
        f"PASS: {len(bit_patterns):,}/{len(bit_patterns):,} exact numeric serializations match Node JSON.stringify."
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
