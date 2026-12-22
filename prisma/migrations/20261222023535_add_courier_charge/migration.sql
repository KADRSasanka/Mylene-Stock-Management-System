-- AlterTable
ALTER TABLE "StockReceipt" ADD COLUMN     "courierCharge" DECIMAL(10,2) NOT NULL DEFAULT 0,
ADD COLUMN     "courierNote" TEXT NOT NULL DEFAULT '';
