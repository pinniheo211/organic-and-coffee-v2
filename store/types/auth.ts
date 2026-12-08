export type UserRole = "customer" | "staff" | "admin";

export interface User {
  id: string;
  email: string;
  name: string;
  preferredName?: string | null;
  phone?: string | null;
  birthday?: string | null;
  role: UserRole;
  emailVerified?: boolean;
  status?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ProfileResponse {
  data: User;
  requestId: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
  phone?: string | null;
  confirmPassword?: string;
}

export interface VerifyEmailInput {
  token: string;
}

export interface ResendVerificationInput {
  email: string;
}

export interface MfaChallengeVerifyInput {
  challengeToken: string;
  otpCode: string;
}

export interface AuthResponse {
  user?: User;
  accessToken?: string;
  refreshToken?: string;
  expiresIn?: number;
  tokenType?: string;
  guestClaimToken?: string;
  requiresMfa?: boolean;
  challengeToken?: string;
}

export interface SessionState {
  authenticated: boolean;
  user: User | null;
  guestId?: string;
  expiresAt?: string;
}

export interface ForgotPasswordInput {
  email: string;
}

export interface ResetPasswordInput {
  token: string;
  password: string;
}

export interface ChangePasswordInput {
  currentPassword: string;
  newPassword: string;
}

export interface UpdateProfileInput {
  name?: string;
  preferredName?: string | null;
  phone?: string | null;
  birthday?: string | null;
}

export interface CustomerAddress {
  id: string;
  recipientName: string;
  phone: string;
  line1: string;
  line2?: string | null;
  suburb: string;
  state: string;
  postcode: string;
  country: string;
  isDefault: boolean;
}

export interface CreateAddressInput {
  recipientName: string;
  phone: string;
  line1: string;
  line2?: string | null;
  suburb: string;
  state: string;
  postcode: string;
  country?: string;
  isDefault?: boolean;
}
