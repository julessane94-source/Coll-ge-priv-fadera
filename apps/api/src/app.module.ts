import { Module } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";
import { AuthModule } from "./auth/auth.module";
import { AdminController } from "./admin/admin.controller";
import { HealthController } from "./health.controller";
import { PrismaModule } from "./prisma/prisma.module";
import { SchoolModule } from "./school/school.module";

@Module({
  imports: [
    PrismaModule,
    AuthModule,
    SchoolModule,
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 120 }])
  ],
  controllers: [HealthController, AdminController],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }]
})
export class AppModule {}
