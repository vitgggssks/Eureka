import { Injectable, UnauthorizedException, ConflictException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { PrismaService } from "../common/prisma.service";
import { hashPassword, verifyPassword } from "../util/password";

@Injectable()
export class AuthService {
  constructor(private prisma: PrismaService, private jwt: JwtService) {}

  async register(email: string, name: string, password: string, role: "user" | "partner") {
    const exists = await this.prisma.user.findUnique({ where: { email } });
    if (exists) throw new ConflictException("Email already registered");
    const user = await this.prisma.user.create({
      data: { email, name, passwordHash: hashPassword(password), role: role ?? "user" }
    });
    return { user: this.publicUser(user), token: await this.token(user) };
  }

  async login(email: string, password: string) {
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user || !verifyPassword(password, user.passwordHash)) {
      throw new UnauthorizedException("Invalid credentials");
    }
    return { user: this.publicUser(user), token: await this.token(user) };
  }

  private async token(user: { id: string; role: string }) {
    return this.jwt.signAsync({ sub: user.id, role: user.role });
  }

  private publicUser(u: { id: string; email: string; name: string; role: string }) {
    return { id: u.id, email: u.email, name: u.name, role: u.role };
  }
}
