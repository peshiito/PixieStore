-- AlterTable
ALTER TABLE `Order` ADD COLUMN `expiresAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    ADD COLUMN `paymentRequestId` VARCHAR(64) NULL,
    MODIFY `status` ENUM('PAGO', 'PENDIENTE', 'ENTREGADO', 'REVISION', 'DEMORADO', 'FALLIDO', 'VENCIDO') NOT NULL DEFAULT 'PAGO';

-- CreateTable
CREATE TABLE `Payment` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `orderId` INTEGER NOT NULL,
    `amountArs` INTEGER NOT NULL,
    `kind` VARCHAR(40) NOT NULL,
    `payer` VARCHAR(40) NULL,
    `webhookId` VARCHAR(100) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `Payment_orderId_idx`(`orderId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ChytapayWebhook` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `webhookId` VARCHAR(100) NOT NULL,
    `signature` CHAR(64) NOT NULL,
    `event` VARCHAR(60) NOT NULL,
    `referenceId` VARCHAR(100) NULL,
    `receivedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `ChytapayWebhook_webhookId_key`(`webhookId`),
    UNIQUE INDEX `ChytapayWebhook_signature_key`(`signature`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE INDEX `Order_status_expiresAt_idx` ON `Order`(`status`, `expiresAt`);

-- AddForeignKey
ALTER TABLE `Payment` ADD CONSTRAINT `Payment_orderId_fkey` FOREIGN KEY (`orderId`) REFERENCES `Order`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
