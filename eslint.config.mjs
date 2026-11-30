import nextCoreWebVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";

/** @type {import('eslint').Linter.Config[]} */
const eslintConfig = [
  { ignores: [".next/**", ".open-next/**", "node_modules/**", "_store-templates/_tooling/**"] },
  ...nextCoreWebVitals,
  ...nextTypescript,
];

export default eslintConfig;
