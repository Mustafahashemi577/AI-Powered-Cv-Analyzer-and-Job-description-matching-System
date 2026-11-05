import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import type { LoginPayload, User } from "../api/auth.api";
import {
  getMe,
  login as loginRequest,
  logout as logoutRequest,
} from "../api/auth.api";
import { AuthContext } from "../context/AuthContext";

export default function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // When the app opens, ask the server "who am I?"
  // Success -> we are logged in. 401 -> nobody is logged in.
  useEffect(() => {
    getMe()
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => setIsLoading(false));
  }, []);

  const login = async (payload: LoginPayload) => {
    await loginRequest(payload); // the server sets the cookie
    setUser(await getMe()); // then we load the user
  };

  const logout = async () => {
    await logoutRequest(); // the server deletes the cookie
    setUser(null);
  };

  return (
    <AuthContext value={{ user, isLoading, login, logout }}>
      {children}
    </AuthContext>
  );
}
