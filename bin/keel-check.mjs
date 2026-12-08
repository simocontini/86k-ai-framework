#!/usr/bin/env node
import process from "node:process";
import { runChecks } from "../checks/cli.mjs";

process.exitCode = await runChecks(process.argv.slice(2));
