import { Button } from "@/components/ui/button";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { zodResolver } from "@hookform/resolvers/zod";
import { isAxiosError } from "axios";
import type { ComponentProps } from "react";
import type { Control } from "react-hook-form";
import { Controller, useForm } from "react-hook-form";
import { Link, useLocation, useNavigate } from "react-router";
import AuthLayout from "../components/AuthLayout";
import { useAuth } from "../hooks/useAuth";
import { loginSchema, type LoginFormValues } from "../schemas/login.schema";

type TextFieldName = "email" | "password";

type TextFieldProps = Omit<
  ComponentProps<typeof Input>,
  "name" | "value" | "defaultValue"
> & {
  control: Control<LoginFormValues>;
  name: TextFieldName;
  label: string;
};

function TextField({ control, name, label, ...inputProps }: TextFieldProps) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid}>
          <FieldLabel htmlFor={name}>{label}</FieldLabel>
          <Input
            {...inputProps}
            {...field}
            value={field.value ?? ""}
            id={name}
            aria-invalid={fieldState.invalid}
          />
          {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
        </Field>
      )}
    />
  );
}

const LoginPage = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  // The verify page sends the user here with this mark after a successful verification
  const justVerified =
    (location.state as { verified?: boolean } | null)?.verified === true;

  const {
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const onSubmit = async (values: LoginFormValues) => {
    try {
      await login({
        email: values.email,
        password: values.password,
      });
    } catch (error) {
      if (isAxiosError(error) && error.response?.status === 401) {
        setError("root", { message: "Incorrect email or password" });
        return;
      }
      if (isAxiosError(error) && error.response?.status === 403) {
        // The password is right but the email is not verified yet.
        // The server has sent a new code, so ask the user to type it.
        navigate("/verify-email", { state: { email: values.email } });
        return;
      }
      setError("root", { message: "Something went wrong. Please try again." });
    }
  };

  return (
    <AuthLayout>
      <h1 className="text-2xl font-bold tracking-tight">Welcome back</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Log in to continue analysing your CVs.
      </p>

      {justVerified && (
        <p role="status" className="mt-4 text-sm text-primary">
          Email verified. You can log in now.
        </p>
      )}

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-8">
        <FieldGroup>
          <TextField
            control={control}
            name="email"
            label="Email"
            type="email"
            autoComplete="email"
          />

          <TextField
            control={control}
            name="password"
            label="Password"
            type="password"
            autoComplete="current-password"
          />
          {errors.root && (
            <p role="alert" className="text-sm text-destructive">
              {errors.root.message}
            </p>
          )}

          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? "Logging in" : "Log in"}
          </Button>
        </FieldGroup>
      </form>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        Don't have an account?{" "}
        <Link to="/signup" className="font-medium text-primary hover:underline">
          Register
        </Link>
      </p>
    </AuthLayout>
  );
};

export default LoginPage;
