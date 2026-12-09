import { PrismaClient } from '@prisma/client';
import { BcryptHasher } from '../../security/BcryptHasher';

const prisma = new PrismaClient();

async function main(): Promise<void> {
  const masterEmail = (process.env.MASTER_EMAIL || 'master@calebechurch.org').trim().toLowerCase();
  const masterFullName = process.env.MASTER_FULL_NAME || 'Administrador Master TI';
  const masterPassword = process.env.MASTER_PASSWORD || 'Master@2026!Calebe';

  // Idempotência: evita erro ou duplicação caso o seed seja executado mais de uma vez
  const existingMaster = await prisma.user.findUnique({
    where: { email: masterEmail },
  });

  if (existingMaster) {
    console.log(`[Seed] Usuário MASTER (${masterEmail}) já existe. Nenhuma alteração necessária.`);
    return;
  }

  const hasher = new BcryptHasher();
  const passwordHash = await hasher.hash(masterPassword);

  const createdMaster = await prisma.user.create({
    data: {
      fullName: masterFullName,
      birthDate: new Date('1990-01-01T00:00:00.000Z'),
      email: masterEmail,
      passwordHash,
      cargo: 'Tecnologia da Informação / Presidência',
      uncao: 'Liderança Master',
      role: 'MASTER',
      status: 'ACTIVE',
      internalCode: 'CCB-001',
    },
  });

  await prisma.auditLog.create({
    data: {
      action: 'INITIAL_MASTER_SEED',
      details: `Usuário MASTER inicial (${createdMaster.email}) criado com código ${createdMaster.internalCode}.`,
      userId: createdMaster.id,
    },
  });

  console.log(`[Seed] Usuário MASTER criado com sucesso: ${createdMaster.email} (${createdMaster.internalCode})`);
}

main()
  .catch((error) => {
    console.error('[Seed] Falha ao executar seed inicial:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
