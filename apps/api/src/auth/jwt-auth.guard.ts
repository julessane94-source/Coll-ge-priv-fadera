import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly prisma: PrismaService
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const cookieToken = request.cookies?.["fode_session"];
    const header = request.headers?.authorization as string | undefined;
    const bearerToken = header?.startsWith("Bearer ") ? header.slice(7) : undefined;
    const token = cookieToken || bearerToken;

    if (!token) throw new UnauthorizedException("Authentification requise.");

    try {
      const payload = await this.jwt.verifyAsync(token);
      if (typeof payload.sub !== "string") {
        throw new UnauthorizedException("Session invalide ou expirée.");
      }

      // Reload the account on each protected request so disabled users and
      // changed roles take effect immediately instead of waiting for token expiry.
      const user = await this.prisma.user.findUnique({
        where: { id: payload.sub },
        select: { id: true, email: true, firstName: true, lastName: true, role: true, status: true, mustChangePassword: true }
      });

      if (!user || user.status !== "ACTIVE") {
        throw new UnauthorizedException("Compte indisponible.");
      }

      const route = String(request.path || request.url || "");
      const allowedDuringPasswordChange = route.endsWith("/auth/change-password") || route.endsWith("/auth/me");
      if (user.mustChangePassword && !allowedDuringPasswordChange) {
        throw new UnauthorizedException("Vous devez changer votre mot de passe provisoire avant de continuer.");
      }

      request.user = {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role
      };
      return true;
    } catch (error) {
      if (error instanceof UnauthorizedException) throw error;
      throw new UnauthorizedException("Session invalide ou expirée.");
    }
  }
}
