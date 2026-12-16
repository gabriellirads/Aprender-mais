import { PrismaClient } from "@prisma/client";
import { APIError } from "better-auth/api";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
const cache = globalThis as typeof globalThis & { prisma?: PrismaClient };
export const db = cache.prisma ?? new PrismaClient();
if (process.env.NODE_ENV !== "production") cache.prisma = db;
export const auth = betterAuth({
  database: prismaAdapter(db, { provider: "postgresql" }),
  user: { additionalFields: { role: { type: "string", required: true } } },
  databaseHooks: {
    user: {
      create: {
        async before(user) {
          if (
            !("role" in user) ||
            (user.role !== "STUDENT" && user.role !== "TEACHER")
          ) {
            throw new APIError("BAD_REQUEST", {
              message: "Selecione Aluno ou Professor.",
            });
          }
        },
      },
      update: {
        async before(changes) {
          if ("role" in changes) {
            throw new APIError("FORBIDDEN", {
              message: "O tipo da conta não pode ser alterado.",
            });
          }
        },
      },
    },
  },
  emailAndPassword: { enabled: true },
});
