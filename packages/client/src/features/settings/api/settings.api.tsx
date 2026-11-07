import { api } from "@/api/axios";
import type { MessageResponse } from "@/features/auth/api/auth.api";

export type ChangePasswordPayload = {
  currentPassword: string;
  newPassword: string;
};

export async function changePassword(payload: ChangePasswordPayload) {
  const { data } = await api.patch<MessageResponse>(
    "/users/me/password",
    payload,
  );
  return data;
}
