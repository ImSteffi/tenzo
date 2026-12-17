import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // Rules added with the React Compiler lint set (eslint-plugin-react-hooks 6). The 3D viewer code predates them and
    // breaks them on purpose in places (refs written during render for the render loop). Shown as warnings so CI stays
    // useful; turn back to "error" once SplatStage is cleaned up.
    rules: {
      "react-hooks/refs": "warn",
      "react-hooks/set-state-in-effect": "warn",
      "react-hooks/immutability": "warn",
      // Demo pages link with plain <a> on purpose: a full page load resets the 3D viewer.
      "@next/next/no-html-link-for-pages": "warn",
    },
  },
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // The vendored SuperSplat viewer build (PlayCanvas, MIT) and test output.
    "viewer/**",
    "playwright-report/**",
    "test-results/**",
    // Static scripts served as-is to the 3D viewer (not bundled, not TypeScript).
    "public/**/*.js",
  ]),
]);

export default eslintConfig;
