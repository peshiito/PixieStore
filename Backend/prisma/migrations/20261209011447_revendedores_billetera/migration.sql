-- CreateTable
CREATE TABLE `ResellerMovement` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `resellerId` INTEGER NOT NULL,
    `type` ENUM('TOPUP', 'PURCHASE', 'REFUND', 'ADJUSTMENT', 'WITHDRAWAL') NOT NULL,
    `amountArs` INTEGER NOT NULL,
    `balanceAfter` INTEGER NOT NULL,
    `reference` VARCHAR(120) NOT NULL,
    `reason` VARCHAR(200) NULL,
    `adminId` INTEGER NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `ResellerMovement_reference_key`(`reference`),
    INDEX `ResellerMovement_resellerId_createdAt_idx`(`resellerId`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `ResellerMovement` ADD CONSTRAINT `ResellerMovement_resellerId_fkey` FOREIGN KEY (`resellerId`) REFERENCES `Reseller`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ResellerMovement` ADD CONSTRAINT `ResellerMovement_adminId_fkey` FOREIGN KEY (`adminId`) REFERENCES `Admin`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
