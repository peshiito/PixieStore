-- CreateTable
CREATE TABLE `Review` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `orderId` INTEGER NOT NULL,
    `rating` TINYINT NOT NULL,
    `text` VARCHAR(280) NULL,
    `showNick` BOOLEAN NOT NULL DEFAULT true,
    `nick` VARCHAR(60) NULL,
    `playerLast4` VARCHAR(4) NOT NULL,
    `diamonds` INTEGER NOT NULL,
    `imageFile` VARCHAR(64) NULL,
    `status` ENUM('PUBLISHED', 'HELD', 'HIDDEN') NOT NULL,
    `heldReason` VARCHAR(120) NULL,
    `hiddenReason` VARCHAR(200) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `Review_orderId_key`(`orderId`),
    INDEX `Review_status_createdAt_idx`(`status`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `RevocationRequest` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `code` VARCHAR(12) NOT NULL,
    `orderCode` VARCHAR(20) NOT NULL,
    `orderId` INTEGER NULL,
    `orderStatus` ENUM('PAGO', 'PENDIENTE', 'ENTREGADO', 'REVISION', 'DEMORADO', 'FALLIDO', 'VENCIDO') NULL,
    `name` VARCHAR(60) NOT NULL,
    `contact` VARCHAR(100) NOT NULL,
    `reason` VARCHAR(500) NULL,
    `ip` VARCHAR(45) NULL,
    `handled` BOOLEAN NOT NULL DEFAULT false,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `RevocationRequest_code_key`(`code`),
    INDEX `RevocationRequest_handled_createdAt_idx`(`handled`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `Review` ADD CONSTRAINT `Review_orderId_fkey` FOREIGN KEY (`orderId`) REFERENCES `Order`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `RevocationRequest` ADD CONSTRAINT `RevocationRequest_orderId_fkey` FOREIGN KEY (`orderId`) REFERENCES `Order`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
