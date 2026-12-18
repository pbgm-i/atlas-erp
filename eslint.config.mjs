import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const config = [
  ...nextVitals,
  ...nextTs,
  {
    ignores: [
      ".next-e2e/**",
      "tests/.tmp/**",
      ".next/**",
      "node_modules/**",
      "src/generated/**",
      "next-env.d.ts",
      "playwright-report/**",
      "test-results/**",
    ],
  },
  {
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }],
    },
  },
  {
    // Règle d'architecture : l'interface n'appelle JAMAIS directement les services ni la base.
    // Elle passe par les Server Actions (src/server/actions).
    files: [
      "src/components/**/*.{ts,tsx}",
      "src/app/**/*-form.tsx",
      "src/app/**/*-manager.tsx",
      "src/app/**/*.client.tsx",
    ],
    rules: {
      "@typescript-eslint/no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/server/services/*", "@/server/db", "@/server/core/*", "@/server/queries/*"],
              allowTypeImports: true,
              message:
                "Un composant passe par une Server Action (@/server/actions/*), jamais directement par un service ou la base.",
            },
          ],
        },
      ],
    },
  },
];

export default config;
