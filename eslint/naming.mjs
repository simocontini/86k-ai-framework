/**
 * Identifier naming rules (standard NAM, see standards/core/02-naming.md).
 * Applied through @typescript-eslint/naming-convention.
 */

export const BOOLEAN_PREFIXES = ["is", "has", "can", "should", "was", "will", "did", "needs", "allows"];

/** Rules that need no type information. */
export const namingRules = [
  { selector: "default", format: ["camelCase"], leadingUnderscore: "allow", trailingUnderscore: "forbid" },
  { selector: "import", format: null },
  { selector: "variable", format: ["camelCase", "UPPER_CASE", "PascalCase"], leadingUnderscore: "allow" },
  { selector: "function", format: ["camelCase", "PascalCase"] },
  { selector: "parameter", format: ["camelCase", "PascalCase"], leadingUnderscore: "allow" },
  { selector: "typeLike", format: ["PascalCase"] },
  { selector: "enumMember", format: ["PascalCase", "UPPER_CASE"] },
  { selector: "classProperty", format: ["camelCase", "UPPER_CASE"], leadingUnderscore: "allow" },
  // Payload keys, headers and external contracts keep the shape the other side dictates.
  { selector: ["objectLiteralProperty", "typeProperty", "objectLiteralMethod"], format: null },
];

/** Rules that need type information (`typed: true`). */
export const typedNamingRules = [
  {
    selector: ["variable", "parameter"],
    types: ["boolean"],
    format: ["PascalCase"],
    prefix: BOOLEAN_PREFIXES,
    leadingUnderscore: "allow",
  },
  { selector: ["variable", "parameter"], modifiers: ["destructured"], format: null },
  // Unpacked component props and options keep the contract's names (`disabled`, `asChild`, `open`).
  { selector: ["variable", "parameter"], modifiers: ["destructured"], types: ["boolean"], format: null },
];
