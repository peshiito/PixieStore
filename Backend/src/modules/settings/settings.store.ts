import type { Prisma } from '../../generated/prisma/client.js';
import { logger } from '../../lib/logger.js';
import { prisma } from '../../lib/prisma.js';
import { SETTINGS, type SettingKey, type SettingValue } from './settings.schemas.js';

/**
 * Lee un ajuste. Si no existe o lo guardado no valida, devuelve los valores por defecto (nunca rompe
 * la tienda por un ajuste roto).
 */
export async function readSetting<K extends SettingKey>(key: K): Promise<SettingValue<K>> {
  const row = await prisma.setting.findUnique({ where: { key } });
  const parsed = SETTINGS[key].safeParse(row?.value ?? {});
  if (parsed.success) return parsed.data as SettingValue<K>;
  logger.warn({ key }, 'Ajuste guardado inválido: se usan los valores por defecto');
  return SETTINGS[key].parse({}) as SettingValue<K>;
}

/** Guarda un ajuste completo (validado). */
export async function writeSetting<K extends SettingKey>(
  key: K,
  value: SettingValue<K>,
): Promise<SettingValue<K>> {
  const clean = SETTINGS[key].parse(value) as SettingValue<K>;
  const json = clean as unknown as Prisma.InputJsonValue;
  await prisma.setting.upsert({
    where: { key },
    update: { value: json },
    create: { key, value: json },
  });
  return clean;
}
