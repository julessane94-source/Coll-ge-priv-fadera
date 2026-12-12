import { PrismaClient, UserRole } from "@prisma/client";
import * as argon2 from "argon2";

async function main() {
  const email = process.env.INITIAL_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.INITIAL_ADMIN_PASSWORD;
  const firstName = process.env.INITIAL_ADMIN_FIRST_NAME?.trim();
  const lastName = process.env.INITIAL_ADMIN_LAST_NAME?.trim();

  if (!email || !password || !firstName || !lastName) {
    throw new Error("Renseignez INITIAL_ADMIN_EMAIL, INITIAL_ADMIN_PASSWORD, INITIAL_ADMIN_FIRST_NAME et INITIAL_ADMIN_LAST_NAME.");
  }
  if (password.length < 14) {
    throw new Error("Le mot de passe initial doit contenir au moins 14 caractères.");
  }

  const prisma = new PrismaClient();
  try {
    const existingUsers = await prisma.user.count();
    if (existingUsers > 0) {
      throw new Error("Amorçage refusé : un utilisateur existe déjà. Utilisez la procédure d'administration.");
    }

    const passwordHash = await argon2.hash(password, {
      type: argon2.argon2id,
      memoryCost: 19456,
      timeCost: 2,
      parallelism: 1
    });

    await prisma.user.create({
      data: {
        email,
        passwordHash,
        firstName,
        lastName,
        role: UserRole.PRINCIPAL,
        status: "ACTIVE"
      }
    });
    process.stdout.write("Compte Principal initial créé. Conservez les identifiants hors du dépôt.\n");
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  process.stderr.write((error instanceof Error ? error.message : "Échec de l'amorçage") + "\n");
  process.exitCode = 1;
});
