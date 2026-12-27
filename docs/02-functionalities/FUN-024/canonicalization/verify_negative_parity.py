#!/usr/bin/env python3
"""Compare Python/ECMAScript rejection parity for invalid canonicalization inputs.

Requires Python 3.11+ and Node.js. Standard library only.
Run: python3 verify_negative_parity.py
Reference harness only; it does not invoke EPER runtime code.
"""
from __future__ import annotations
import importlib.util
import json
import subprocess
import sys
from pathlib import Path

CHECKER = Path(__file__).with_name("verify_canonicalization_vectors.py")
NODE = r"""
function canonical(value, seen = new Set()) {
  if (value === null) return "null";
  if (typeof value === "string" || typeof value === "boolean") return JSON.stringify(value);
  if (typeof value === "number") {
    if (!Number.isFinite(value)) throw new Error("ACTION_PROPOSAL_PAYLOAD_INVALID");
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    if (seen.has(value)) throw new Error("ACTION_PROPOSAL_PAYLOAD_INVALID");
    seen.add(value);
    const result = "[" + value.map(item => canonical(item, seen)).join(",") + "]";
    seen.delete(value);
    return result;
  }
  if (typeof value === "object" && value !== null) {
    if (seen.has(value)) throw new Error("ACTION_PROPOSAL_PAYLOAD_INVALID");
    const prototype = Object.getPrototypeOf(value);
    if (prototype !== Object.prototype && prototype !== null) throw new Error("ACTION_PROPOSAL_PAYLOAD_INVALID");
    seen.add(value);
    const entries = Object.entries(value).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0);
    const result = "{" + entries.map(([key, item]) => {
      if (item === undefined) throw new Error("ACTION_PROPOSAL_PAYLOAD_INVALID");
      return JSON.stringify(key) + ":" + canonical(item, seen);
    }).join(",") + "}";
    seen.delete(value);
    return result;
  }
  throw new Error("ACTION_PROPOSAL_PAYLOAD_INVALID");
}
const outcomes = [];
function add(name, make) {
  try { canonical(make()); outcomes.push([name, "ACCEPT"]); }
  catch (_) { outcomes.push([name, "REJECT"]); }
}
add("undefined_value", () => undefined);
add("function_value", () => function unsupported() {});
add("symbol_value", () => Symbol("x"));
add("bigint_value", () => 1n);
add("nan_value", () => NaN);
add("positive_infinity", () => Infinity);
add("negative_infinity", () => -Infinity);
add("undefined_object_member", () => ({x: undefined}));
add("function_object_member", () => ({x: () => 1}));
add("symbol_object_member", () => ({x: Symbol("x")}));
add("bigint_object_member", () => ({x: 1n}));
add("date_non_plain_object", () => new Date(0));
add("map_non_plain_object", () => new Map([["x", 1]]));
add("set_non_plain_object", () => new Set([1]));
add("class_non_plain_object", () => new (class Example { constructor() { this.x = 1; } })());
add("custom_prototype_object", () => Object.create({inherited: true}));
add("symbol_keyed_member", () => { const o = {x: 1}; o[Symbol("hidden")] = 2; return o; });
add("sparse_array_hole", () => new Array(1));
add("cyclic_array", () => { const a = []; a.push(a); return a; });
add("cyclic_object", () => { const o = {}; o.self = o; return o; });
add("shared_noncyclic_reference", () => { const x = {v: 1}; return {a: x, b: x}; });
const malformed = ['{"a":', '{"a":1,}', '{a:1}', '"\\x"', 'null trailing', '[1,,2]', '{"a":NaN}'];
for (let i = 0; i < malformed.length; i++) {
  try { JSON.parse(malformed[i]); outcomes.push(["malformed_json_" + i, "ACCEPT"]); }
  catch (_) { outcomes.push(["malformed_json_" + i, "REJECT"]); }
}
process.stdout.write(JSON.stringify(outcomes));
"""

class DictSubclass(dict):
    pass

class CustomMapping:
    def __init__(self):
        self.x = 1

class Unsupported:
    pass

def load_checker():
    spec = importlib.util.spec_from_file_location("eper_canonicalization_checker", CHECKER)
    if spec is None or spec.loader is None:
        raise RuntimeError("cannot load sibling canonicalization checker")
    module = importlib.util.module_from_spec(spec)
    sys.modules[spec.name] = module
    spec.loader.exec_module(module)
    return module

def outcome(checker, factory):
    try:
        checker.canonical(factory())
        return "ACCEPT"
    except (TypeError, ValueError, RecursionError):
        return "REJECT"

def strict_json(text):
    def reject_constant(value):
        raise ValueError("non-standard JSON constant: " + value)
    return json.loads(text, parse_constant=reject_constant)

def main():
    checker = load_checker()
    cyclic_array = []
    cyclic_array.append(cyclic_array)
    cyclic_object = {}
    cyclic_object["self"] = cyclic_object
    shared = {"v": 1}
    cases = {
        "undefined_value": lambda: Unsupported(),
        "function_value": lambda: (lambda: None),
        "symbol_value": lambda: Unsupported(),
        "bigint_value": lambda: __import__("decimal").Decimal(1),
        "nan_value": lambda: float("nan"),
        "positive_infinity": lambda: float("inf"),
        "negative_infinity": lambda: -float("inf"),
        "undefined_object_member": lambda: {"x": Unsupported()},
        "function_object_member": lambda: {"x": lambda: 1},
        "symbol_object_member": lambda: {"x": Unsupported()},
        "bigint_object_member": lambda: {"x": __import__("decimal").Decimal(1)},
        "date_non_plain_object": lambda: __import__("datetime").datetime(2000, 1, 1),
        "map_non_plain_object": lambda: CustomMapping(),
        "set_non_plain_object": lambda: {1},
        "class_non_plain_object": lambda: CustomMapping(),
        "custom_prototype_object": lambda: DictSubclass(x=1),
        "symbol_keyed_member": lambda: {1: 2, "x": 1},
        "sparse_array_hole": lambda: [Unsupported()],
        "cyclic_array": lambda: cyclic_array,
        "cyclic_object": lambda: cyclic_object,
        "shared_noncyclic_reference": lambda: {"a": shared, "b": shared},
    }
    malformed = ['{"a":', '{"a":1,}', '{a:1}', '"\\x"', 'null trailing', '[1,,2]', '{"a":NaN}']
    for index, raw in enumerate(malformed):
        name = "malformed_json_" + str(index)
        try:
            strict_json(raw)
            cases[name] = lambda: None
        except (ValueError, json.JSONDecodeError):
            cases[name] = lambda: (_ for _ in ()).throw(ValueError("malformed JSON"))

    result = subprocess.run(["node", "-e", NODE], text=True, capture_output=True, check=True)
    javascript = dict(json.loads(result.stdout))
    failures = []
    for name, factory in cases.items():
        python = outcome(checker, factory)
        node = javascript.get(name)
        print(f'{"PASS" if python == node else "FAIL"} {name}: Python={python} JavaScript={node}')
        if python != node:
            failures.append((name, python, node))
    if set(javascript) != set(cases):
        failures.append(("case_inventory", sorted(cases), sorted(javascript)))
    print(f"Cases compared: {len(cases)}")
    if failures:
        print("FAIL: rejection-parity mismatches: " + repr(failures))
        return 1
    print(f"PASS: {len(cases)}/{len(cases)} Python/JavaScript acceptance decisions match.")
    return 0

if __name__ == "__main__":
    raise SystemExit(main())
