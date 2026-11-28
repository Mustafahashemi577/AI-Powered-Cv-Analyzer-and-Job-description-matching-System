import { Button } from "@/components/ui/button";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSeparator,
  InputOTPSlot,
} from "@/components/ui/input-otp";
import { isAxiosError } from "axios";
import { REGEXP_ONLY_DIGITS } from "input-otp";
import type { FormEvent } from "react";
import { useEffect, useRef, useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router";
import { resendCode } from "../api/auth.api";
import AuthLayout from "../components/AuthLayout";
import { useAuth } from "../hooks/useAuth";

const CODE_LENGTH = 6;
const RESEND_WAIT_SECONDS = 60; // the same wait as on the server

// The message sent by the server, or our own text
function getServerMessage(error: unknown, fallback: string) {
  if (isAxiosError<{ message?: unknown }>(error)) {
    const message = error.response?.data?.message;
    if (typeof message === "string") return message;
  }
  return fallback;
}

function VerifyEmailContent({ email }: { email: string }) {
  const { verifyEmail } = useAuth();
  const navigate = useNavigate();
  const otpInput = useRef<HTMLInputElement>(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  // A code was sent just before this page opened, so the next one can be asked for in 60 seconds
  const [secondsLeft, setSecondsLeft] = useState(RESEND_WAIT_SECONDS);

  // Put the cursor in the code boxes when the page opens
  useEffect(() => {
    otpInput.current?.focus();
  }, []);

  // Counts down one second at a time
  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = window.setTimeout(
      () => setSecondsLeft(secondsLeft - 1),
      1000,
    );
    return () => window.clearTimeout(timer);
  }, [secondsLeft]);

  const handleVerify = async (event: FormEvent) => {
    event.preventDefault();
    if (code.length < CODE_LENGTH) return;

    setError("");
    setInfo("");
    setIsVerifying(true);
    try {
      await verifyEmail({ email, code });
    } catch (err) {
      // The code was accepted, but the browser could not use the session cookie.
      if (isAxiosError(err) && err.response?.status === 401) {
        navigate("/login", { replace: true, state: { verified: true } });
        return;
      }
      setError(
        getServerMessage(err, "Something went wrong. Please try again."),
      );
      setCode(""); // start again with empty boxes
      otpInput.current?.focus();
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResend = async () => {
    setError("");
    setInfo("");
    setIsResending(true);
    try {
      await resendCode(email);
      setSecondsLeft(RESEND_WAIT_SECONDS);
      setInfo("A new code was sent. Check your inbox.");
    } catch (err) {
      setError(
        getServerMessage(err, "Could not send the code. Please try again."),
      );
    } finally {
      setIsResending(false);
    }
  };

  const hasError = error !== "";

  return (
    <AuthLayout>
      <h1 className="text-2xl font-bold tracking-tight">Check your email</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        We sent a 6-digit code to{" "}
        <span className="font-medium text-foreground">{email}</span>. It expires
        in 10 minutes.
      </p>

      <form onSubmit={handleVerify} className="mt-8">
        <InputOTP
          ref={otpInput}
          maxLength={CODE_LENGTH}
          value={code}
          onChange={(value) => {
            setCode(value);
            setError("");
          }}
          pattern={REGEXP_ONLY_DIGITS}
          containerClassName="justify-center"
        >
          <InputOTPGroup>
            <InputOTPSlot
              index={0}
              aria-invalid={hasError}
              className="size-11 text-lg"
            />
            <InputOTPSlot
              index={1}
              aria-invalid={hasError}
              className="size-11 text-lg"
            />
            <InputOTPSlot
              index={2}
              aria-invalid={hasError}
              className="size-11 text-lg"
            />
          </InputOTPGroup>
          <InputOTPSeparator />
          <InputOTPGroup>
            <InputOTPSlot
              index={3}
              aria-invalid={hasError}
              className="size-11 text-lg"
            />
            <InputOTPSlot
              index={4}
              aria-invalid={hasError}
              className="size-11 text-lg"
            />
            <InputOTPSlot
              index={5}
              aria-invalid={hasError}
              className="size-11 text-lg"
            />
          </InputOTPGroup>
        </InputOTP>

        {error && (
          <p role="alert" className="mt-4 text-center text-sm text-destructive">
            {error}
          </p>
        )}
        {info && (
          <p role="status" className="mt-4 text-center text-sm text-primary">
            {info}
          </p>
        )}

        <Button
          type="submit"
          className="mt-6 w-full"
          disabled={isVerifying || code.length < CODE_LENGTH}
        >
          {isVerifying ? "Verifying…" : "Verify email"}
        </Button>
      </form>

      <div className="mt-6 text-center text-sm text-muted-foreground">
        Didn&apos;t get the code?{" "}
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={secondsLeft > 0 || isResending}
          onClick={handleResend}
        >
          {secondsLeft > 0
            ? `Resend code in ${secondsLeft}s`
            : isResending
              ? "Sending…"
              : "Resend code"}
        </Button>
      </div>

      <p className="mt-4 text-center text-sm text-muted-foreground">
        Wrong email?{" "}
        <Link to="/signup" className="font-medium text-primary hover:underline">
          Sign up again
        </Link>
        {" · "}
        <Link to="/login" className="font-medium text-primary hover:underline">
          Back to log in
        </Link>
      </p>
    </AuthLayout>
  );
}

export default function VerifyEmailPage() {
  const location = useLocation();
  // The signup and login pages pass the email along with the navigation
  const email = (location.state as { email?: string } | null)?.email;

  // Opened without an email (for example typed in the address bar): nothing to verify
  if (!email) return <Navigate to="/login" replace />;

  return <VerifyEmailContent email={email} />;
}
