import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { Reflector } from "@nestjs/core";
import { ROLES_KEY, AppRole } from "./roles.decorator";
import { PrismaService } from "./prisma.service";

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private jwt: JwtService, private prisma: PrismaService, private reflector: Reflector) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const req = ctx.switchToHttp().getRequest();
    const header: string | undefined = req.headers["authorization"];
    const token = header?.startsWith("Bearer ") ? header.slice(7) : undefined;

    // API-key auth for server-to-server integrations
    if (!token && header) return true; // handled by ApiKeyGuard where applicable

    const required = this.reflector.getAllAndOverride<AppRole[] | undefined>(ROLES_KEY, [ctx.getHandler(), ctx.getClass()]);
    if (!token) {
      // endpoints without @Roles are public (catalog reads)
      return !required || required.length === 0;
    }
    let payload: { sub: string; role: AppRole };
    try {
      payload = await this.jwt.verifyAsync(token);
    } catch {
      throw new UnauthorizedException("Invalid token");
    }
    const user = await this.prisma.user.findUnique({ where: { id: payload.sub } });
    if (!user) throw new UnauthorizedException();
    req.user = user;
    if (required && required.length > 0 && !required.includes(user.role)) return false;
    return true;
  }
}
