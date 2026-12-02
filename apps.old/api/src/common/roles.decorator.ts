import { SetMetadata } from "@nestjs/common";
export type AppRole = "user" | "partner" | "admin";
export const ROLES_KEY = "gw_roles";
export const Roles = (...roles: AppRole[]) => SetMetadata(ROLES_KEY, roles);
