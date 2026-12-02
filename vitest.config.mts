import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "src"),
    },
  },
  test: {
    environment: "node",
    include: ["tests/unit/**/*.test.ts"],
    coverage: {
      provider: "v8",
      reporter: ["text", "html"],
      include: ["src/**/*.ts"],
      exclude: [
        "src/app/**",
        "src/**/*.d.ts",
        "src/proxy.ts", // exercised by the HTTP integration script against a real server, not a unit test
        "src/shared/ui/cn.ts", // trivial clsx/tailwind-merge wrapper
      ],
    },
  },
});
