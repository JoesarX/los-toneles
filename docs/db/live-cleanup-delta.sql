-- DropForeignKey
ALTER TABLE "CashOrder" DROP CONSTRAINT "CashOrder_sessionId_fkey";

-- DropForeignKey
ALTER TABLE "CashOrder" DROP CONSTRAINT "CashOrder_userId_fkey";

-- DropForeignKey
ALTER TABLE "CashOrderItem" DROP CONSTRAINT "CashOrderItem_orderId_fkey";

-- DropForeignKey
ALTER TABLE "CashOrderItem" DROP CONSTRAINT "CashOrderItem_productId_fkey";

-- AlterTable
ALTER TABLE "User" DROP COLUMN "isCashier",
DROP COLUMN "password";

-- DropTable
DROP TABLE "CashOrder";

-- DropTable
DROP TABLE "CashOrderItem";

