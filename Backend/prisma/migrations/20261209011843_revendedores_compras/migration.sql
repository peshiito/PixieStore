-- AlterTable
ALTER TABLE `Order` ADD COLUMN `resellerId` INTEGER NULL;

-- AlterTable
ALTER TABLE `Package` ADD COLUMN `resellerPriceArs` INTEGER NULL;

-- AlterTable
ALTER TABLE `ProviderOrder` ADD COLUMN `refundedAt` DATETIME(3) NULL;

-- AddForeignKey
ALTER TABLE `Order` ADD CONSTRAINT `Order_resellerId_fkey` FOREIGN KEY (`resellerId`) REFERENCES `Reseller`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
