import { useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import type { LoginPayload, User, VerifyEmailPayload } from "../api/auth.api";
import {
  getMe,
  login as loginRequest,
  logout as logoutRequest,
  verifyEmail as verifyEmailRequest,
} from "../api/auth.api";
import { AuthContext } from "../context/AuthContext";

// The picture link is valid for 5 minutes, so we ask for a fresh one every 4
const REFRESH_EVERY_MS = 4 * 60 * 1000;
const FIRST_RETRY_MS = 1000;
const MAX_RETRY_MS = 10000;

function isUnauthorized(error: unknown) {
  return isAxiosError(error) && error.response?.status === 401;
}

export default function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  // undefined means the cookie still needs to be checked. null is a confirmed guest.
  const [user, setUser] = useState<User | null>();
  const [reconnecting, setReconnecting] = useState(false);
  const checking = user === undefined;
  const signedOut = user === null;

  useEffect(() => {
    if (signedOut) {
      queryClient.clear();
      return;
    }

    const controller = new AbortController();
    let timer: number;
    let retryDelay = FIRST_RETRY_MS;

    async function checkSession() {
      try {
        const profile = await getMe(controller.signal);
        if (controller.signal.aborted) return;
        setUser((current) => current === null ? null : profile);
        setReconnecting(false);
        retryDelay = FIRST_RETRY_MS;
        if (!checking) timer = window.setTimeout(checkSession, REFRESH_EVERY_MS);
      } catch (error) {
        if (controller.signal.aborted) return;
        if (isUnauthorized(error)) {
          setUser(null);
          setReconnecting(false);
          return;
        }
        if (checking) setReconnecting(true);
        timer = window.setTimeout(checkSession, retryDelay);
        retryDelay = Math.min(retryDelay * 2, MAX_RETRY_MS);
      }
    }

    if (checking) void checkSession();
    else timer = window.setTimeout(checkSession, REFRESH_EVERY_MS);

    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [checking, signedOut, queryClient]);

  const loadSession = async () => {
    try {
      setUser(await getMe());
    } catch (error) {
      if (isUnauthorized(error)) throw error;
      // The cookie was issued. Resume the session check if the API went away.
      setReconnecting(true);
      setUser(undefined);
    }
  };

  const login = async (payload: LoginPayload) => {
    await loginRequest(payload);
    await loadSession();
  };

  const verifyEmail = async (payload: VerifyEmailPayload) => {
    await verifyEmailRequest(payload);
    await loadSession();
  };

  const logout = async () => {
    await logoutRequest(); // the server deletes the cookie
    setUser(null);
  };

  if (checking) {
    return (
      <div
        role="status"
        className="grid min-h-dvh place-items-center text-sm text-muted-foreground"
      >
        {reconnecting ? "Reconnecting…" : "Loading…"}
      </div>
    );
  }

  return (
    <AuthContext value={{ user, login, verifyEmail, logout, setUser }}>
      {children}
    </AuthContext>
  );
}
