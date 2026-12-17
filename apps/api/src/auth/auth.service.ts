import { ConflictException, Injectable, UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { UserRole } from "@prisma/client";
import * as argon2 from "argon2";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService
  ) {}

  async login(identifier: string, password: string) {
    const value = identifier.trim();
    const normalizedEmail = value.includes("@") ? value.toLowerCase() : `parent.${value.replace(/\D/g, "")}@parents.fodefadera.local`;
    let user = value.includes("@") ? await this.prisma.user.findUnique({ where: { email: normalizedEmail } }) : null;
    if (!value.includes("@")) {
      const student = await this.prisma.student.findUnique({ where: { matricule: value.toUpperCase() }, include: { user: true } });
      user = student?.user ?? await this.prisma.user.findUnique({ where: { email: normalizedEmail } });
    }

    if (!user || user.status !== "ACTIVE") {
      throw new UnauthorizedException("Identifiants incorrects.");
    }

    const validPassword = await argon2.verify(user.passwordHash, password).catch(() => false);
    if (!validPassword) {
      throw new UnauthorizedException("Identifiants incorrects.");
    }

    return this.issueSession(user);
  }

  async changePassword(userId: string, currentPassword: string, newPassword: string) {
    if (newPassword.length < 12) throw new ConflictException("Le nouveau mot de passe doit contenir au moins 12 caractères.");
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user || !(await argon2.verify(user.passwordHash, currentPassword).catch(() => false))) throw new UnauthorizedException("Mot de passe actuel incorrect.");
    const passwordHash = await argon2.hash(newPassword, { type: argon2.argon2id, memoryCost: 19456, timeCost: 2, parallelism: 1 });
    await this.prisma.user.update({ where: { id: userId }, data: { passwordHash, mustChangePassword: false } });
    return { success: true };
  }

  async createInitialPrincipal(email: string, password: string) {
    const configuredEmail = process.env.INITIAL_ADMIN_EMAIL?.trim().toLowerCase();
    const configuredPassword = process.env.INITIAL_ADMIN_PASSWORD;
    const firstName = process.env.INITIAL_ADMIN_FIRST_NAME?.trim();
    const lastName = process.env.INITIAL_ADMIN_LAST_NAME?.trim();

    if (!configuredEmail || !configuredPassword || !firstName || !lastName) {
      throw new ConflictException("La création initiale n'est pas configurée.");
    }
    if (
      email.trim().toLowerCase() !== configuredEmail ||
      password !== configuredPassword
    ) {
      throw new UnauthorizedException("Identifiants d'initialisation invalides.");
    }
    if (configuredPassword.length < 14) {
      throw new ConflictException("Le mot de passe d'initialisation doit contenir au moins 14 caractères.");
    }

    const passwordHash = await argon2.hash(configuredPassword, {
      type: argon2.argon2id,
      memoryCost: 19456,
      timeCost: 2,
      parallelism: 1
    });

    try {
      const user = await this.prisma.$transaction(async (tx) => {
        const existingUsers = await tx.user.count();
        if (existingUsers !== 0) {
          throw new ConflictException("Le compte initial a déjà été créé. Connectez-vous.");
        }
        return tx.user.create({
          data: {
            email: configuredEmail,
            passwordHash,
            firstName,
            lastName,
            role: UserRole.PRINCIPAL,
            status: "ACTIVE"
          }
        });
      }, { isolationLevel: "Serializable" });

      return this.issueSession(user);
    } catch (error) {
      if (error instanceof ConflictException) throw error;
      throw new ConflictException("La création du compte a échoué ou a déjà été effectuée. Essayez de vous connecter.");
    }
  }

  private async issueSession(user: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    role: UserRole;
    mustChangePassword?: boolean;
  }) {
    const safeUser = {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
      mustChangePassword: user.mustChangePassword ?? false
    };

    const accessToken = await this.jwt.signAsync({
      sub: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
      mustChangePassword: user.mustChangePassword ?? false
    });

    return { accessToken, user: safeUser };
  }
}
