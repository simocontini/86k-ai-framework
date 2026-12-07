// The framework lints itself with its own preset (dogfooding).
import { createConfig } from "./eslint/index.mjs";

export default createConfig({ ignores: ["test/fixtures/**"] });
