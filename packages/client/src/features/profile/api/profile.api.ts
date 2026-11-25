import { api } from "@/api/axios";
import type { Gender, User } from "@/features/auth/api/auth.api";

export type UpdateProfilePayload = {
  firstName: string;
  lastName: string;
  dob?: string;
  gender?: Gender;
};

export async function updateProfile(payload: UpdateProfilePayload) {
  const { data } = await api.patch<User>("/users/me", payload);
  return data;
}

export async function uploadPicture(file: File) {
  const formData = new FormData();
  formData.append("file", file);
  const { data } = await api.post<User>("/users/me/picture", formData);
  return data;
}

// Removes the photo. The server answers with the updated profile.
export async function removePicture() {
  const { data } = await api.delete<User>("/users/me/picture");
  return data;
}
