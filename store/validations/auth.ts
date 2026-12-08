import { z } from "zod";

export const loginSchema = z.object({
  email: z
    .string()
    .min(1, "Email is required")
    .email("Invalid email address"),
  password: z
    .string()
    .min(1, "Password is required"),
});

export const registerSchema = z
  .object({
    name: z
      .string()
      .min(1, "Name is required")
      .max(120, "Name cannot exceed 120 characters"),
    email: z
      .string()
      .min(1, "Email is required")
      .email("Invalid email address")
      .max(254, "Email is too long"),
    password: z
      .string()
      .min(12, "Password must be at least 12 characters (per security requirements)")
      .max(128, "Password cannot exceed 128 characters"),
    phone: z.string().max(32).optional().nullable(),
    confirmPassword: z
      .string()
      .min(12, "Confirm password must be at least 12 characters"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const verifyEmailSchema = z.object({
  token: z.string().min(16, "Invalid token").max(128),
});

export const resendVerificationSchema = z.object({
  email: z.string().email("Invalid email address"),
});

export const mfaChallengeVerifySchema = z.object({
  challengeToken: z.string().min(1, "Challenge token is required"),
  otpCode: z.string().min(4, "OTP code is required"),
});

export const forgotPasswordSchema = z.object({
  email: z
    .string()
    .min(1, "Email is required")
    .email("Invalid email address"),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(1, "Reset token is required"),
  password: z
    .string()
    .min(12, "Password must be at least 12 characters")
    .max(128, "Password cannot exceed 128 characters"),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z
    .string()
    .min(12, "New password must be at least 12 characters")
    .max(128, "New password cannot exceed 128 characters"),
});

export const updateProfileSchema = z.object({
  name: z.string().min(1).max(120).optional(),
  preferredName: z.string().max(120).optional().nullable(),
  phone: z.string().max(32).optional().nullable(),
  birthday: z.string().optional().nullable(),
});

export const customerAddressSchema = z.object({
  recipientName: z.string().min(1, "Recipient name is required").max(120),
  phone: z.string().min(1, "Phone number is required").max(32),
  line1: z.string().min(1, "Address line 1 is required").max(200),
  line2: z.string().max(200).optional().nullable(),
  suburb: z.string().min(1, "Suburb is required").max(100),
  state: z.string().min(2, "State is required").max(3),
  postcode: z.string().regex(/^\d{4}$/, "Postcode must be 4 digits"),
  country: z.string().default("AU"),
  isDefault: z.boolean().default(false),
});

export type LoginFormData = z.infer<typeof loginSchema>;
export type RegisterFormData = z.infer<typeof registerSchema>;
export type VerifyEmailFormData = z.infer<typeof verifyEmailSchema>;
export type ResendVerificationFormData = z.infer<typeof resendVerificationSchema>;
export type MfaChallengeVerifyFormData = z.infer<typeof mfaChallengeVerifySchema>;
export type ForgotPasswordFormData = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordFormData = z.infer<typeof resetPasswordSchema>;
export type ChangePasswordFormData = z.infer<typeof changePasswordSchema>;
export type UpdateProfileFormData = z.infer<typeof updateProfileSchema>;
export type CustomerAddressFormData = z.infer<typeof customerAddressSchema>;
