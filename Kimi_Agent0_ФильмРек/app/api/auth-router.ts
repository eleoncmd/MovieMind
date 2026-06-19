import * as cookie from "cookie";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { Session } from "@contracts/constants";
import { getSessionCookieOptions } from "./lib/cookies";
import { createRouter, authedQuery, publicQuery } from "./middleware";
import { createSessionCookie, hashPassword, verifyPassword } from "./auth";
import {
  createUser,
  emailOrUnionIdExists,
  findUserByEmail,
  touchUserSignIn,
} from "./queries/users";

const authInputSchema = z.object({
  email: z.email().trim().toLowerCase(),
  password: z.string().min(6, "Пароль должен быть не короче 6 символов"),
});

const registerInputSchema = authInputSchema.extend({
  name: z.string().trim().min(2, "Введите имя").max(255),
});

export const authRouter = createRouter({
  me: publicQuery.query((opts) => opts.ctx.user ?? null),
  register: publicQuery
    .input(registerInputSchema)
    .mutation(async ({ ctx, input }) => {
      const unionId = `local:${input.email}`;
      const alreadyExists = await emailOrUnionIdExists(input.email, unionId);
      if (alreadyExists) {
        throw new TRPCError({
          code: "CONFLICT",
          message: "Пользователь с таким email уже существует",
        });
      }

      const passwordHash = await hashPassword(input.password);
      const user = await createUser({
        unionId,
        email: input.email,
        name: input.name,
        passwordHash,
        avatar: null,
      });

      const sessionCookie = await createSessionCookie(user.id, ctx.req.headers);
      ctx.resHeaders.append("set-cookie", sessionCookie);
      return user;
    }),
  login: publicQuery.input(authInputSchema).mutation(async ({ ctx, input }) => {
    const user = await findUserByEmail(input.email);
    if (!user?.passwordHash) {
      throw new TRPCError({
        code: "UNAUTHORIZED",
        message: "Неверный email или пароль",
      });
    }

    const passwordValid = await verifyPassword(input.password, user.passwordHash);
    if (!passwordValid) {
      throw new TRPCError({
        code: "UNAUTHORIZED",
        message: "Неверный email или пароль",
      });
    }

    await touchUserSignIn(user.id);
    const sessionCookie = await createSessionCookie(user.id, ctx.req.headers);
    ctx.resHeaders.append("set-cookie", sessionCookie);

    const { passwordHash: _passwordHash, ...safeUser } = user;
    return safeUser;
  }),
  logout: authedQuery.mutation(async ({ ctx }) => {
    const opts = getSessionCookieOptions(ctx.req.headers);
    ctx.resHeaders.append(
      "set-cookie",
      cookie.serialize(Session.cookieName, "", {
        httpOnly: opts.httpOnly,
        path: opts.path,
        sameSite: opts.sameSite?.toLowerCase() as "lax" | "none",
        secure: opts.secure,
        maxAge: 0,
      }),
    );
    return { success: true };
  }),
});
