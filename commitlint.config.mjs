export default {
  extends: ["@commitlint/config-conventional"],
  defaultIgnores: false,
  rules: {
    "type-enum": [
      2,
      "always",
      ["feat", "fix", "docs", "ci", "test", "build", "refactor", "perf", "style", "chore"],
    ],
  },
};
