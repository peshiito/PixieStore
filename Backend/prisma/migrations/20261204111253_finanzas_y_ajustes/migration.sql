-- AlterTable
ALTER TABLE `Order` ADD COLUMN `feeArs` INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE `Package` ADD COLUMN `jadhCostUsd` DECIMAL(12, 4) NULL;

-- AlterTable
ALTER TABLE `ProviderOrder` ADD COLUMN `costUsd` DECIMAL(12, 4) NULL,
    ADD COLUMN `manualCostArs` INTEGER NULL,
    ADD COLUMN `usdRate` DECIMAL(12, 2) NULL,
    MODIFY `status` ENUM('QUEUED', 'SENDING', 'PROCESSING', 'REVIEW', 'COMPLETED', 'FAILED', 'MANUAL') NOT NULL DEFAULT 'QUEUED';

-- CreateTable
CREATE TABLE `Setting` (
    `key` VARCHAR(40) NOT NULL,
    `value` JSON NOT NULL,
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`key`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
