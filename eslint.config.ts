import js from "@eslint/js";
import globals from "globals";
import tseslint from "typescript-eslint";
import pluginVue from "eslint-plugin-vue";
import { defineConfig } from "eslint/config";
import eslintConfigPrettier from "eslint-config-prettier/flat";
export default defineConfig([
  {
    ignores: ["**/dist/**", "**/docs/.vitepress/cache/**", "**/docs/.vitepress/dist/**"]
  },
  {
    files: ["**/*.{js,mjs,cjs,ts,mts,cts,vue}"],
    plugins: { js },
    extends: ["js/recommended"],
    languageOptions: { globals: { ...globals.browser, ...globals.node } }
  },
  tseslint.configs.recommended,
  pluginVue.configs["flat/essential"],
  {
    files: ["**/*.vue"],
    languageOptions: { parserOptions: { parser: tseslint.parser } }
  },
  eslintConfigPrettier,
  {
    rules: {
      "vue/multi-word-component-names": "off",
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "echarts",
              message: "请使用按需注册中心 '@/lib/echarts' 替代全量 'echarts' 导入，以保留 Tree-shaking 优化。"
            }
          ]
        }
      ]
    }
  }
]);
