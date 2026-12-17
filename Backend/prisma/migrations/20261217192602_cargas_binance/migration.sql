-- AlterTable
ALTER TABLE `Reseller` ADD COLUMN `binanceName` VARCHAR(100) NULL;

-- CreateTable
CREATE TABLE `ResellerTopup` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `resellerId` INTEGER NOT NULL,
    `reference` VARCHAR(80) NOT NULL,
    `rawReference` VARCHAR(120) NOT NULL,
    `status` ENUM('PENDING', 'NOT_FOUND', 'REVIEW', 'CREDITED', 'REJECTED') NOT NULL DEFAULT 'PENDING',
    `expectedUsdt` DECIMAL(14, 2) NOT NULL,
    `usdRate` DECIMAL(12, 2) NOT NULL,
    `expectedPayer` VARCHAR(100) NOT NULL,
    `amountUsdt` DECIMAL(14, 2) NULL,
    `currency` VARCHAR(12) NULL,
    `payerName` VARCHAR(100) NULL,
    `txTime` DATETIME(3) NULL,
    `matchedTxId` VARCHAR(80) NULL,
    `creditedArs` INTEGER NULL,
    `reason` VARCHAR(200) NULL,
    `movementId` INTEGER NULL,
    `binanceTxId` VARCHAR(80) NULL,
    `binanceOrderId` VARCHAR(80) NULL,
    `resolvedById` INTEGER NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `ResellerTopup_reference_key`(`reference`),
    UNIQUE INDEX `ResellerTopup_movementId_key`(`movementId`),
    UNIQUE INDEX `ResellerTopup_binanceTxId_key`(`binanceTxId`),
    UNIQUE INDEX `ResellerTopup_binanceOrderId_key`(`binanceOrderId`),
    INDEX `ResellerTopup_status_createdAt_idx`(`status`, `createdAt`),
    INDEX `ResellerTopup_resellerId_createdAt_idx`(`resellerId`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `ResellerTopup` ADD CONSTRAINT `ResellerTopup_resellerId_fkey` FOREIGN KEY (`resellerId`) REFERENCES `Reseller`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
