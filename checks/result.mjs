/**
 * Shared shape of a check result.
 * @typedef {{ name: string, errors: string[], notes: string[] }} CheckResult
 */

/**
 * Creates an empty result for a check.
 * @param {string} name check name
 * @returns {CheckResult}
 */
export function createResult(name) {
  return { name, errors: [], notes: [] };
}
