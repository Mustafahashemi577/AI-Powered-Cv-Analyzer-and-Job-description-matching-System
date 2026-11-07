import { isAxiosError } from "axios";
import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import type { LoginPayload, User } from "../api/auth.api";
import {
  getMe,
  login as loginRequest,
  logout as logoutRequest,
} from "../api/auth.api";
import { AuthContext } from "../context/AuthContext";
const REFRESH_EVERY_MS = 4 * 60 * 1000;

export default function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const isLoggedIn = user !== null;

  useEffect(() => {
    getMe()
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => setIsLoading(false));
  }, []);

  useEffect(() => {
    if (!isLoggedIn) return;

    const timer = setInterval(() => {
      getMe()
        .then(setUser)
        .catch((error: unknown) => {
          if (isAxiosError(error) && error.response?.status === 401) {
            setUser(null);
          }
        });
    }, REFRESH_EVERY_MS);

    return () => clearInterval(timer);
  }, [isLoggedIn]);

  const login = async (payload: LoginPayload) => {
    await loginRequest(payload);
    setUser(await getMe());
  };

  const logout = async () => {
    await logoutRequest();
    setUser(null);
  };

  return (
    <AuthContext value={{ user, isLoading, login, logout, setUser }}>
      {children}
    </AuthContext>
  );
}
