import { Controller, Get, ServiceUnavailableException } from "@nestjs/common";
import { PrismaService } from "./prisma/prisma.service";

@Controller("health")
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async check() {
    let database: "connected" | "unavailable" = "connected";
    try {
      await this.prisma.$queryRaw`SELECT 1`;
    } catch {
      database = "unavailable";
    }
    const result = {
      status: database === "connected" ? "ok" : "degraded",
      database,
      service: "fode-fadera-school-manager-api",
      timestamp: new Date().toISOString()
    } as const;
    if (database === "unavailable") {
      throw new ServiceUnavailableException(result);
    }
    return result;
  }
}

