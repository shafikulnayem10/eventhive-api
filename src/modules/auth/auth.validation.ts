import { z } from "zod";

const emailSchema = z
  .string({ error: "Email is required" })
  .trim()
  .toLowerCase()
  .pipe(z.email("Invalid email address"));

export const signupBodySchema = z.object({
  name: z.string({ error: "Name is required" }).trim().min(1, "Name is required"),
  email: emailSchema,
  password: z
    .string({ error: "Password is required" })
    .min(6, "Password must be at least 6 characters"),
  role: z
    .enum(["attendee", "organizer"], {
      error: "Role must be either attendee or organizer",
    })
    .optional(),
});

export const loginBodySchema = z.object({
  email: emailSchema,
  password: z.string({ error: "Password is required" }).min(1, "Password is required"),
});

export type SignupBody = z.infer<typeof signupBodySchema>;
export type LoginBody = z.infer<typeof loginBodySchema>;