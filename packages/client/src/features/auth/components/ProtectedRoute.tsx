import { Navigate, Outlet } from "react-router";
import { useAuth } from "../hooks/useAuth";

export function GuestRoute() {
  const { user } = useAuth();
  return user ? <Navigate to="/dashboard" replace /> : <Outlet />;
}

export default function ProtectedRoute() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;

  return <Outlet />;
}
