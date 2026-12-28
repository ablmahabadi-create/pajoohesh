import adminScopePlugin from "./scripts/postcss-admin-scope.cjs";

const postcssConfig = {
  plugins: [
    ["@tailwindcss/postcss", {}],
    [adminScopePlugin, {}],
  ],
};

export default postcssConfig;
