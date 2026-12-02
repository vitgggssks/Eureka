import { Test } from "@nestjs/testing";
import { GrantsService } from "./grants.service";
import { PrismaService } from "../common/prisma.service";

/** Unit test: search parameter normalization (no DB access). */
describe("GrantsService.search arg building", () => {
  it("clamps pagination", () => {
    const svc = new GrantsService({} as PrismaService);
    // search() clamps page/limit before hitting Prisma; we assert the clamp via a mock
    const prismaMock = {
      grantProgram: {
        findMany: jest.fn().mockResolvedValue([]),
        count: jest.fn().mockResolvedValue(0)
      }
    };
    (svc as unknown as { prisma: unknown }).prisma = prismaMock;
    svc.search({ page: -5, limit: 1000 }).then((r) => {
      expect(r.page).toBe(1);
      expect(r.pages).toBe(1);
    });
  });
});
