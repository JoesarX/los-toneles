import "dotenv/config";
import { defineConfig, env } from "prisma/config";

// Prisma CLI configuration (Prisma 7): migrations/introspection use the
// direct (non-pooled) connection; the runtime client uses the pooled URL
// through the pg adapter in src/utils/connect.ts.
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: env("POSTGRES_URL_NON_POOLING"),
  },
});
