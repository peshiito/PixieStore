-- CreateTable
CREATE TABLE `Package` (
    `id` VARCHAR(20) NOT NULL,
    `diamonds` INTEGER NOT NULL,
    `priceArs` INTEGER NOT NULL,
    `popular` BOOLEAN NOT NULL DEFAULT false,
    `active` BOOLEAN NOT NULL DEFAULT true,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `jadhProductId` INTEGER NULL,
    `jadhPackageId` INTEGER NULL,
    `jadhAvailable` BOOLEAN NOT NULL DEFAULT true,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Order` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `code` VARCHAR(12) NOT NULL,
    `name` VARCHAR(60) NOT NULL,
    `phone` VARCHAR(20) NOT NULL,
    `playerId` VARCHAR(20) NOT NULL,
    `playerName` VARCHAR(60) NULL,
    `diamonds` INTEGER NOT NULL,
    `totalArs` INTEGER NOT NULL,
    `status` ENUM('PAGO', 'PENDIENTE', 'ENTREGADO', 'REVISION', 'DEMORADO', 'FALLIDO') NOT NULL DEFAULT 'PAGO',
    `paidAt` DATETIME(3) NULL,
    `deliveredAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `Order_code_key`(`code`),
    INDEX `Order_playerId_createdAt_idx`(`playerId`, `createdAt`),
    INDEX `Order_status_updatedAt_idx`(`status`, `updatedAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `OrderLine` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `orderId` INTEGER NOT NULL,
    `packageId` VARCHAR(20) NOT NULL,
    `quantity` TINYINT NOT NULL,
    `unitArs` INTEGER NOT NULL,

    INDEX `OrderLine_orderId_idx`(`orderId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ProviderOrder` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `orderId` INTEGER NOT NULL,
    `packageId` VARCHAR(20) NOT NULL,
    `externalOrderId` VARCHAR(64) NOT NULL,
    `jadhOrderId` VARCHAR(64) NULL,
    `status` ENUM('QUEUED', 'SENDING', 'PROCESSING', 'REVIEW', 'COMPLETED', 'FAILED') NOT NULL DEFAULT 'QUEUED',
    `attempts` INTEGER NOT NULL DEFAULT 0,
    `checks` INTEGER NOT NULL DEFAULT 0,
    `nextCheckAt` DATETIME(3) NULL,
    `lastError` VARCHAR(120) NULL,
    `response` JSON NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `ProviderOrder_externalOrderId_key`(`externalOrderId`),
    INDEX `ProviderOrder_status_nextCheckAt_idx`(`status`, `nextCheckAt`),
    INDEX `ProviderOrder_orderId_idx`(`orderId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `OrderLine` ADD CONSTRAINT `OrderLine_orderId_fkey` FOREIGN KEY (`orderId`) REFERENCES `Order`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `OrderLine` ADD CONSTRAINT `OrderLine_packageId_fkey` FOREIGN KEY (`packageId`) REFERENCES `Package`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ProviderOrder` ADD CONSTRAINT `ProviderOrder_orderId_fkey` FOREIGN KEY (`orderId`) REFERENCES `Order`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ProviderOrder` ADD CONSTRAINT `ProviderOrder_packageId_fkey` FOREIGN KEY (`packageId`) REFERENCES `Package`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
