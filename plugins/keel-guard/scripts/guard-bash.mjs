#!/usr/bin/env node
// PreToolUse(Bash): deny rule bypasses, ask before new dependencies or risky pushes.
import { decideBash, preToolUseOutput } from "./policy.mjs";
import { readPayload } from "./read-stdin.mjs";

const payload = await readPayload();
const result = decideBash(String(payload.tool_input?.command ?? ""));
if (result) process.stdout.write(preToolUseOutput(result));
