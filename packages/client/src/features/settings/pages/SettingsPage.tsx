import FormTextField from "@/components/common/FormTextField";
import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";
import { zodResolver } from "@hookform/resolvers/zod";
import { isAxiosError } from "axios";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link } from "react-router";
import { changePassword } from "../api/settings.api";
import {
  passwordSchema,
  type PasswordFormValues,
} from "../schemas/password.schema";

export default function SettingsPage() {
  const [saved, setSaved] = useState(false);

  const {
    control,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<PasswordFormValues>({
    resolver: zodResolver(passwordSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  const onSubmit = async (values: PasswordFormValues) => {
    setSaved(false);
    try {
      await changePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
      reset(); // empty the three fields
      setSaved(true);
    } catch (error) {
      // 400 = the server explains what is wrong (for example a wrong current password)
      if (
        isAxiosError<{ message?: string }>(error) &&
        error.response?.status === 400
      ) {
        setError("root", {
          message: error.response.data?.message ?? "Could not update password.",
        });
        return;
      }
      setError("root", { message: "Something went wrong. Please try again." });
    }
  };

  return (
    <div className="mx-auto max-w-3xl">
      <p className="eyebrow">Account</p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight">Settings</h1>

      <div className="glass mt-6 p-6 sm:p-8">
        <p className="text-sm">
          Edit your personal details on the{" "}
          <Link
            to="/profile"
            className="font-medium text-primary hover:underline"
          >
            profile page
          </Link>
          .
        </p>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-6">
          <FieldGroup>
            <FormTextField
              control={control}
              name="currentPassword"
              label="Current password"
              type="password"
              autoComplete="current-password"
            />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormTextField
                control={control}
                name="newPassword"
                label="New password"
                type="password"
                autoComplete="new-password"
              />
              <FormTextField
                control={control}
                name="confirmPassword"
                label="Confirm password"
                type="password"
                autoComplete="new-password"
              />
            </div>

            {errors.root && (
              <p role="alert" className="text-sm text-destructive">
                {errors.root.message}
              </p>
            )}
            {saved && (
              <p role="status" className="text-sm text-primary">
                Password updated
              </p>
            )}

            <div className="flex justify-end">
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Updating…" : "Update password"}
              </Button>
            </div>
          </FieldGroup>
        </form>
      </div>
    </div>
  );
}
