import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

// Prisma 7: the client connects through a driver adapter (node-postgres).
// Runtime uses the pooled URL; migrations use the direct URL configured
// in prisma.config.ts.
const connectionString =
  process.env.POSTGRES_PRISMA_URL ??
  process.env.POSTGRES_URL ??
  process.env.DATABASE_URL;

if (!connectionString) {
  // Do not throw at import time: unit tests import modules that transitively
  // import this client without DB env. Queries will fail loudly per-request
  // (generic 500s) until a real connection string is configured.
  console.error(
    "[prisma] Missing database connection string (POSTGRES_PRISMA_URL / POSTGRES_URL / DATABASE_URL); queries will fail."
  );
}

const prismaClientSingleton = () => {
  const adapter = new PrismaPg({
    connectionString:
      connectionString ??
      "postgresql://invalid:invalid@127.0.0.1:1/invalid",
  });
  return new PrismaClient({ adapter });
};

type PrismaClientSingleton = ReturnType<typeof prismaClientSingleton>;

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClientSingleton | undefined;
};

export const prisma = globalForPrisma.prisma ?? prismaClientSingleton();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
