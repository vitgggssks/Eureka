import { Body, Controller, Get, Post, Req, UseGuards } from "@nestjs/common";
import { AuthService } from "./auth.service";
import { JwtAuthGuard } from "../common/jwt-auth.guard";
import { IsEmail, IsOptional, IsString, MinLength } from "class-validator";

class RegisterDto {
  @IsEmail() email!: string;
  @IsString() @MinLength(8) password!: string;
  @IsString() name!: string;
  @IsOptional() @IsString() role?: "user" | "partner";
}
class LoginDto {
  @IsEmail() email!: string;
  @IsString() password!: string;
}

@Controller("auth")
@UseGuards(JwtAuthGuard)
export class AuthController {
  constructor(private auth: AuthService) {}

  @Post("register")
  register(@Body() dto: RegisterDto) { return this.auth.register(dto.email, dto.name, dto.password, dto.role ?? "user"); }

  @Post("login")
  login(@Body() dto: LoginDto) { return this.auth.login(dto.email, dto.password); }

  @Get("me")
  me(@Req() req: { user: { id: string; email: string; name: string; role: string } }) {
    return { user: req.user };
  }
}
