import { z } from 'zod';

export const RegisterSchema = z.object({
  name: z
    .string()
    .min(2, { message: 'Name must be at least 2 characters long' })
    .max(60, { message: 'Name cannot exceed 60 characters' })
    .trim(),
  email: z
    .string()
    .email({ message: 'Please provide a valid email address' })
    .toLowerCase()
    .trim(),
  password: z
    .string()
    .min(8, { message: 'Password must be at least 8 characters long' })
    .regex(/[A-Z]/, { message: 'Password must contain at least one uppercase letter' })
    .regex(/[a-z]/, { message: 'Password must contain at least one lowercase letter' })
    .regex(/[0-9]/, { message: 'Password must contain at least one digit' })
    .regex(/[^A-Za-z0-9]/, { message: 'Password must contain at least one special symbol' }),
  termsAccepted: z
    .boolean()
    .refine((val) => val === true, { message: 'You must accept the Terms of Service & Privacy Policy' }),
});

export const LoginSchema = z.object({
  email: z
    .string()
    .email({ message: 'Please provide a valid email address' })
    .toLowerCase()
    .trim(),
  password: z.string().min(1, { message: 'Password is required' }),
  rememberMe: z.boolean().optional().default(false),
});

export const ForgotPasswordSchema = z.object({
  email: z
    .string()
    .email({ message: 'Please provide a valid email address' })
    .toLowerCase()
    .trim(),
});

export const ResetPasswordSchema = z.object({
  token: z.string().min(10, { message: 'Invalid or missing password reset token' }),
  newPassword: z
    .string()
    .min(8, { message: 'Password must be at least 8 characters long' })
    .regex(/[A-Z]/, { message: 'Password must contain at least one uppercase letter' })
    .regex(/[a-z]/, { message: 'Password must contain at least one lowercase letter' })
    .regex(/[0-9]/, { message: 'Password must contain at least one digit' })
    .regex(/[^A-Za-z0-9]/, { message: 'Password must contain at least one special symbol' }),
});

export const VerifyEmailSchema = z.object({
  token: z.string().min(6, { message: 'Invalid or missing email verification token' }),
});

export const GoogleAuthSchema = z.object({
  googleId: z.string().min(1, { message: 'Google ID is required' }),
  email: z.string().email({ message: 'Valid Google email is required' }).toLowerCase(),
  name: z.string().min(1, { message: 'User name is required' }),
  photoURL: z.string().url().optional(),
});

export type RegisterInput = z.infer<typeof RegisterSchema>;
export type LoginInput = z.infer<typeof LoginSchema>;
export type ForgotPasswordInput = z.infer<typeof ForgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof ResetPasswordSchema>;
export type VerifyEmailInput = z.infer<typeof VerifyEmailSchema>;
export type GoogleAuthInput = z.infer<typeof GoogleAuthSchema>;
