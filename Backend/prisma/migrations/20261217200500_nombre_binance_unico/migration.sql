-- AlterTable
ALTER TABLE `Reseller` ADD COLUMN `binanceKey` VARCHAR(100) NULL;

-- Nombres ya cargados (la carga por Binance es nueva: a lo sumo los de prueba)
UPDATE `Reseller` SET `binanceKey` = LOWER(TRIM(`binanceName`)) WHERE `binanceName` IS NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX `Reseller_binanceKey_key` ON `Reseller`(`binanceKey`);
