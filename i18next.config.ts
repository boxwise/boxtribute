export default {
  locales: ["en", "it", "de", "fr"],
  extract: {
    input: "{front/src,shared-front/src,shared-components}/**/*.{ts,tsx}",
    ignore: [
      "**/node_modules/**",
      "**/coverage/**",
      "**/dist/**",
      "**/*.test.{ts,tsx}",
      "**/*.stories.{ts,tsx}",
      "**/tests/**",
      "**/mocks/**",
    ],
    output: "locales/{{language}}/{{namespace}}.json",
  },
};
