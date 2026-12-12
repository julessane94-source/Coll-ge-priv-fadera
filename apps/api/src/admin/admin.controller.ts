import { Controller, Get, UseGuards } from "@nestjs/common";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { Roles } from "../auth/roles.decorator";
import { RolesGuard } from "../auth/roles.guard";
import { CurrentUser, AuthenticatedUser } from "../auth/current-user.decorator";

@Controller("admin")
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles("PRINCIPAL", "SUPER_ADMIN")
export class AdminController {
  @Get("overview")
  overview(@CurrentUser() user: AuthenticatedUser) {
    return {
      message: "Accès direction autorisé.",
      principal: {
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role
      },
      modulesReady: false
    };
  }
}
