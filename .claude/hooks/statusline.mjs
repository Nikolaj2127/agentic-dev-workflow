#!/usr/bin/env node
// @ts-check
/// <reference types="node" />
/**
 * Status line: model name, context used and session cost. Prints only the
 * fields the input has.
 */
import { readFileSync } from "node:fs";

/** @type {any} */
let data = {};
try {
  data = JSON.parse(readFileSync(0, "utf8"));
} catch {
  // Print what we can: nothing.
}

const parts = [];
const model = data?.model?.display_name;
if (model) parts.push(model);
const used = data?.context_window?.used_percentage;
if (typeof used === "number") parts.push(`ctx ${Math.round(used)}%`);
const cost = data?.cost?.total_cost_usd;
if (typeof cost === "number") parts.push(`$${cost.toFixed(2)}`);
process.stdout.write(parts.join(" | "));
