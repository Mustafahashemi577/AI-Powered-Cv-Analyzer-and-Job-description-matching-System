import { useQueryClient } from "@tanstack/react-query";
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

// The picture link is valid for 5 minutes, so we ask for a fresh one every 4
const REFRESH_EVERY_MS = 4 * 60 * 1000;

export default function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const isLoggedIn = user !== null;

  // When the app opens, ask the server "who am I?"
  // Success -> we are logged in. 401 -> nobody is logged in.
  useEffect(() => {
    getMe()
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => setIsLoading(false));
  }, []);

  // When nobody is logged in, forget all cached data,
  // so the next person to log in never sees it
  useEffect(() => {
    if (!isLoggedIn) queryClient.clear();
  }, [isLoggedIn, queryClient]);

  // While logged in, ask again every 4 minutes to keep the picture link fresh
  useEffect(() => {
    if (!isLoggedIn) return;

    const timer = setInterval(() => {
      getMe()
        .then(setUser)
        .catch((error: unknown) => {
          // The session has ended: ProtectedRoute will show the login page
          if (isAxiosError(error) && error.response?.status === 401) {
            setUser(null);
          }
        });
    }, REFRESH_EVERY_MS);

    return () => clearInterval(timer);
  }, [isLoggedIn]);

  const login = async (payload: LoginPayload) => {
    await loginRequest(payload); // the server sets the cookie
    setUser(await getMe()); // then we load the user
  };

  const logout = async () => {
    await logoutRequest(); // the server deletes the cookie
    setUser(null);
  };

  return (
    <AuthContext value={{ user, isLoading, login, logout, setUser }}>
      {children}
    </AuthContext>
  );
}
