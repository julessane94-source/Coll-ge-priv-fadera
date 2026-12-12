import { Test } from "@nestjs/testing";
import { HealthController } from "./health.controller";
import { PrismaService } from "./prisma/prisma.service";

describe("HealthController", () => {
  it("reports service identity", async () => {
    const prisma = { $queryRaw: jest.fn().mockResolvedValue([{ "?column?": 1 }]) };
    const module = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [{ provide: PrismaService, useValue: prisma }]
    }).compile();
    const controller = module.get(HealthController);
    const result = await controller.check();
    expect(result.service).toBe("fode-fadera-school-manager-api");
    expect(result.status).toBe("ok");
  });
});
