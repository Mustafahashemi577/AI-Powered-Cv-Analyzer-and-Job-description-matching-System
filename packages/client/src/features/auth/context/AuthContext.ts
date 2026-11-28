import { createContext } from "react";
import type { LoginPayload, User, VerifyEmailPayload } from "../api/auth.api";

export type AuthContextValue = {
  user: User | null;
  login: (payload: LoginPayload) => Promise<void>;
  verifyEmail: (payload: VerifyEmailPayload) => Promise<void>;
  logout: () => Promise<void>;
  setUser: (user: User) => void;
};

export const AuthContext = createContext<AuthContextValue | null>(null);
