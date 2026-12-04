/* eslint-disable no-console -- script de terminal */
import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';
import { passwordSchema } from '../src/modules/auth/auth.schemas.js';
import { hashPassword } from '../src/modules/auth/password.js';
import { prisma } from '../src/lib/prisma.js';

/**
 * Crea un usuario del panel. El primero tiene que ser el dueño (Ezequiel):
 *   npm run admin:create -- --email ezequiel@ejemplo.com --name Ezequiel --owner
 * La contraseña se pide en la terminal sin mostrarse (mínimo 12 caracteres). No hay contraseñas por
 * defecto. Para automatizar se puede pasar en ADMIN_PASSWORD (nunca escribirla en un archivo del repo).
 */
const arg = (name: string) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : undefined;
};

async function askHidden(question: string): Promise<string> {
  const rl = createInterface({ input: stdin, output: stdout, terminal: true });
  const write = (rl as unknown as { _writeToOutput: (s: string) => void })._writeToOutput;
  (rl as unknown as { _writeToOutput: (s: string) => void })._writeToOutput = (s) =>
    write.call(rl, s.startsWith(question) ? s : '');
  const answer = await rl.question(question);
  rl.close();
  stdout.write('\n');
  return answer;
}

const email = arg('email')?.toLowerCase();
const name = arg('name');
const owner = process.argv.includes('--owner');
if (!email || !name) throw new Error('Uso: npm run admin:create -- --email X --name Y [--owner]');
if (await prisma.admin.count({ where: { email } })) throw new Error(`Ya existe ${email}`);
const password = passwordSchema.parse(
  process.env['ADMIN_PASSWORD'] ?? (await askHidden('Contraseña: ')),
);
await prisma.admin.create({
  data: {
    email,
    name,
    role: owner ? 'OWNER' : 'STAFF',
    passwordHash: await hashPassword(password),
  },
});
console.log(`Listo: ${name} <${email}> (${owner ? 'dueño' : 'ayudante'}). Entrá en /panel.`);
await prisma.$disconnect();
