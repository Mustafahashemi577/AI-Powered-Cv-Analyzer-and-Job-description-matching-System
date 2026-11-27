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
import { Link, useNavigate } from "react-router";
import { signup } from "../api/auth.api";
import AuthLayout from "../components/AuthLayout";
import type { SignupFormValues } from "../schemas/signup.schema";
import { signupSchema } from "../schemas/signup.schema";

type TextFieldName =
  | "firstName"
  | "lastName"
  | "email"
  | "dob"
  | "password"
  | "confirmPassword";

type TextFieldProps = Omit<
  ComponentProps<typeof Input>,
  "name" | "value" | "defaultValue"
> & {
  control: Control<SignupFormValues>;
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

export default function SignupPage() {
  const navigate = useNavigate();

  const {
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<SignupFormValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      dob: "",
      gender: "",
      password: "",
      confirmPassword: "",
    },
  });
  const onSubmit = async (values: SignupFormValues) => {
    try {
      await signup({
        email: values.email,
        password: values.password,
        firstName: values.firstName,
        lastName: values.lastName,
        dob: values.dob || undefined,
        gender: values.gender || undefined,
      });
      navigate("/verify-email", { state: { email: values.email } });
    } catch (error) {
      if (isAxiosError(error) && error.response?.status === 409) {
        setError("email", { message: "This email is already registered" });
        return;
      }
      if (isAxiosError(error) && error.response?.status === 503) {
        setError("root", {
          message:
            "We could not send the verification email. Please try again in a moment.",
        });
        return;
      }
      setError("root", { message: "Something went wrong. Please try again." });
    }
  };
  return (
    <AuthLayout>
      <h1 className="text-2xl font-bold tracking-tight">Create your account</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Start matching your CV to the right jobs.
      </p>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-8">
        <FieldGroup>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <TextField
              control={control}
              name="firstName"
              label="First name"
              autoComplete="given-name"
            />
            <TextField
              control={control}
              name="lastName"
              label="Last name"
              autoComplete="family-name"
            />
          </div>

          <TextField
            control={control}
            name="email"
            label="Email"
            type="email"
            autoComplete="email"
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <TextField
              control={control}
              name="dob"
              label="Date of birth (optional)"
              type="date"
              autoComplete="bday"
            />

            <Controller
              control={control}
              name="gender"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="gender">Gender (optional)</FieldLabel>
                  <select
                    {...field}
                    id="gender"
                    className="h-9 w-full rounded-lg border border-input bg-transparent px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    <option value="">Prefer not to say</option>
                    <option value="MALE">Male</option>
                    <option value="FEMALE">Female</option>
                  </select>
                  {fieldState.invalid && (
                    <FieldError errors={[fieldState.error]} />
                  )}
                </Field>
              )}
            />
          </div>

          <TextField
            control={control}
            name="password"
            label="Password"
            type="password"
            autoComplete="new-password"
          />
          <TextField
            control={control}
            name="confirmPassword"
            label="Confirm password"
            type="password"
            autoComplete="new-password"
          />

          {errors.root && (
            <p role="alert" className="text-sm text-destructive">
              {errors.root.message}
            </p>
          )}

          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? "Creating account…" : "Create account"}
          </Button>
        </FieldGroup>
      </form>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link to="/login" className="font-medium text-primary hover:underline">
          Log in
        </Link>
      </p>
    </AuthLayout>
  );
}
