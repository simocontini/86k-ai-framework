#!/usr/bin/env node
// PreToolUse(Edit|Write|MultiEdit): protect secrets, managed files, gates and tests.
import { decideEdit, editFromPayload, preToolUseOutput } from "./policy.mjs";
import { readPayload } from "./read-stdin.mjs";

const payload = await readPayload();
const result = decideEdit(editFromPayload(payload));
if (result) process.stdout.write(preToolUseOutput(result));
