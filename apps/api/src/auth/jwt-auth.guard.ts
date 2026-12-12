import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly jwt: JwtService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const cookieToken = request.cookies?.["fode_session"];
    const header = request.headers?.authorization as string | undefined;
    const bearerToken = header?.startsWith("Bearer ") ? header.slice(7) : undefined;
    const token = cookieToken || bearerToken;

    if (!token) throw new UnauthorizedException("Authentification requise.");

    try {
      const payload = await this.jwt.verifyAsync(token);
      request.user = {
        id: payload.sub,
        email: payload.email,
        firstName: payload.firstName,
        lastName: payload.lastName,
        role: payload.role
      };
      return true;
    } catch {
      throw new UnauthorizedException("Session invalide ou expirée.");
    }
  }
}
