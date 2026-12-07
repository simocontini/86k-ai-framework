import { createConfig } from "@86k/ai-framework/eslint";

export default createConfig({
  typed: true,
  tsconfigRootDir: import.meta.dirname,
  // ignores: ["apps/web/src/legacy/**"],   // only with an ADR
  // layerOptions: { dataAccessModules: ["drizzle-orm", "pg"] },
});
