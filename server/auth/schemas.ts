import { z } from "zod";
import { isValidName, namesMatch } from "@/shared/lib/validations";

const nameSchema = z.string().trim().refine(isValidName);

const passwordSchema = z
  .string()
  .min(8)
  .regex(/[A-Z]/)
  .regex(/[0-9]/)
  .refine((value) => new TextEncoder().encode(value).length <= 72);

export const signUpSchema = z
  .object({
    name: nameSchema,
    surname: nameSchema,
    email: z.string().trim().email().max(254),
    password: passwordSchema,
    locale: z.enum(["ka", "en"]),
  })
  .refine((data) => namesMatch(data.name, data.surname));

export const verifyCodeSchema = z.object({
  email: z.string().trim().email().max(254),
  code: z.string().regex(/^\d{4}$/),
});

export const resendCodeSchema = z.object({
  email: z.string().trim().email().max(254),
  locale: z.enum(["ka", "en"]),
});