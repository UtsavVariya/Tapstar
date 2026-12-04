import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { generateCardCode, generatePassword } from '../src/lib/utils';

const prisma = new PrismaClient();

async function main() {
  if (process.env.NODE_ENV === 'production' || process.env.SEED_DEMO_DATA !== 'true') {
    throw new Error('Demo seeding is disabled. Set SEED_DEMO_DATA=true in a non-production environment.');
  }

  let cardCode = generateCardCode('DEMO', 10);
  while (await prisma.card.findUnique({ where: { card_code: cardCode }, select: { id: true } })) {
    cardCode = generateCardCode('DEMO', 10);
  }

  const username = `demo_${cardCode.toLowerCase()}`;
  const password = generatePassword(16);
  await prisma.card.create({
    data: {
      card_code: cardCode,
      username,
      password_hash: await bcrypt.hash(password, 12),
    },
  });

  console.log('Created one unconfigured demo card. Keep these local credentials private:');
  console.log(`Card code: ${cardCode}`);
  console.log(`Username: ${username}`);
  console.log(`Password: ${password}`);
}

main()
  .catch((error) => {
    console.error('Demo seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
