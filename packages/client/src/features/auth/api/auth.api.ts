import { api } from "@/api/axios";

export type Gender = "MALE" | "FEMALE";

export type SignupPayload = {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  dob?: string;
  gender?: Gender;
};

export type LoginPayload = {
  email: string;
  password: string;
};

export type VerifyEmailPayload = {
  email: string;
  code: string;
};

export type SignupResponse = {
  id: string;
};

export type MessageResponse = {
  message: string;
};

export type User = {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  dob: string | null;
  gender: Gender | null;
  imageUrl: string | null;
};

export async function signup(payload: SignupPayload) {
  const { data } = await api.post<SignupResponse>("/auth/signup", payload);
  return data;
}

export async function login(payload: LoginPayload) {
  const { data } = await api.post<MessageResponse>("/auth/login", payload);
  return data;
}

export async function verifyEmail(payload: VerifyEmailPayload) {
  const { data } = await api.post<MessageResponse>(
    "/auth/verify-email",
    payload,
  );
  return data;
}

export async function resendCode(email: string) {
  const { data } = await api.post<MessageResponse>("/auth/resend-code", {
    email,
  });
  return data;
}

export async function logout() {
  const { data } = await api.post<MessageResponse>("/auth/logout");
  return data;
}

export async function getMe(signal?: AbortSignal) {
  const { data } = await api.get<User>("/auth/me", { signal, timeout: 10000 });
  return data;
}
