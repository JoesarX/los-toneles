-- User roles/permissions + blocking (Admin -> Usuarios).
-- Existing isAdmin users become full administrators (all permissions),
-- so nobody loses panel access on deploy.
ALTER TABLE "User" ADD COLUMN "role" TEXT NOT NULL DEFAULT 'customer';
ALTER TABLE "User" ADD COLUMN "permissions" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
ALTER TABLE "User" ADD COLUMN "isBlocked" BOOLEAN NOT NULL DEFAULT false;

UPDATE "User"
SET "role" = 'admin',
    "permissions" = ARRAY['orders', 'register', 'products', 'stats', 'feedback', 'users']::TEXT[]
WHERE "isAdmin" = true;
