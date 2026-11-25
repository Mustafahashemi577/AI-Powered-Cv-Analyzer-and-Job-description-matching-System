import Avatar from "@/components/common/Avatar";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import FormTextField from "@/components/common/FormTextField";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { User } from "@/features/auth/api/auth.api";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { zodResolver } from "@hookform/resolvers/zod";
import type { ChangeEvent } from "react";
import { useRef, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { Link } from "react-router";
import {
  removePicture,
  updateProfile,
  uploadPicture,
} from "../api/profile.api";
import {
  profileSchema,
  type ProfileFormValues,
} from "../schemas/profile.schema";

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_IMAGE_SIZE = 2 * 1024 * 1024; // 2 MB, the same limit as the server

function ProfileContent({ user }: { user: User }) {
  const { setUser } = useAuth();
  const fileInput = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isRemoving, setIsRemoving] = useState(false);
  // While this is true, the "Remove your photo?" dialog is open
  const [showRemoveDialog, setShowRemoveDialog] = useState(false);
  const [photoError, setPhotoError] = useState("");
  const [saved, setSaved] = useState(false);

  // The photo buttons wait while a photo request is running
  const isPhotoBusy = isUploading || isRemoving;

  const {
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    // The form starts with the user's current data
    defaultValues: {
      firstName: user.firstName,
      lastName: user.lastName,
      dob: user.dob ? user.dob.slice(0, 10) : "", // "2000-01-15T00:00..." -> "2000-01-15"
      gender: user.gender ?? "",
    },
  });

  const onSubmit = async (values: ProfileFormValues) => {
    setSaved(false);
    try {
      const updated = await updateProfile({
        firstName: values.firstName,
        lastName: values.lastName,
        dob: values.dob || undefined,
        gender: values.gender || undefined,
      });
      setUser(updated); // the sidebar shows the new name right away
      setSaved(true);
    } catch {
      setError("root", {
        message: "Could not save your changes. Please try again.",
      });
    }
  };

  // Runs when the user picks an image file
  const handlePhotoChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = ""; // so the same file can be picked again later
    if (!file) return;

    // Quick checks in the browser. The server checks again.
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setPhotoError("Please choose a JPEG, PNG or WebP image.");
      return;
    }
    if (file.size > MAX_IMAGE_SIZE) {
      setPhotoError("The image must be 2 MB or smaller.");
      return;
    }

    setPhotoError("");
    setIsUploading(true);
    try {
      setUser(await uploadPicture(file)); // new picture link for the whole app
    } catch {
      setPhotoError("Could not upload the photo. Please try again.");
    } finally {
      setIsUploading(false);
    }
  };

  // The user confirmed in the dialog: remove the photo
  const confirmRemovePhoto = async () => {
    setPhotoError("");
    setIsRemoving(true);
    try {
      setUser(await removePicture()); // the avatar goes back to the initials
    } catch {
      setPhotoError("Could not remove the photo. Please try again.");
    } finally {
      setIsRemoving(false);
      setShowRemoveDialog(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl">
      <p className="eyebrow">Account</p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight">Profile</h1>

      <div className="glass mt-6 p-6 sm:p-8">
        {/* Photo */}
        <div className="flex items-center gap-4">
          <Avatar user={user} className="size-20 text-2xl" />
          <div>
            <input
              ref={fileInput}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={handlePhotoChange}
            />
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={isPhotoBusy}
                onClick={() => fileInput.current?.click()}
              >
                {isUploading
                  ? "Uploading…"
                  : user.imageUrl
                    ? "Change photo"
                    : "Add photo"}
              </Button>

              {/* Only when there is a photo to remove */}
              {user.imageUrl && (
                <Button
                  type="button"
                  variant="ghost"
                  className="text-destructive"
                  disabled={isPhotoBusy}
                  onClick={() => setShowRemoveDialog(true)}
                >
                  Remove photo
                </Button>
              )}
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              JPEG, PNG or WebP, up to 2 MB. Photo changes are saved
              immediately.
            </p>
            {photoError && (
              <p role="alert" className="mt-2 text-sm text-destructive">
                {photoError}
              </p>
            )}
          </div>
        </div>

        {/* Details */}
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-8">
          <FieldGroup>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormTextField
                control={control}
                name="firstName"
                label="First name"
                autoComplete="given-name"
              />
              <FormTextField
                control={control}
                name="lastName"
                label="Last name"
                autoComplete="family-name"
              />

              {/* The email cannot be changed */}
              <Field>
                <FieldLabel htmlFor="email">Email</FieldLabel>
                <Input id="email" value={user.email} disabled readOnly />
              </Field>

              <FormTextField
                control={control}
                name="dob"
                label="Date of birth"
                type="date"
                autoComplete="bday"
              />

              <Controller
                control={control}
                name="gender"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="gender">Gender</FieldLabel>
                    <select
                      {...field}
                      id="gender"
                      className="h-9 w-full rounded-lg border border-input bg-transparent px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                    >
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

            {errors.root && (
              <p role="alert" className="text-sm text-destructive">
                {errors.root.message}
              </p>
            )}
            {saved && (
              <p role="status" className="text-sm text-primary">
                Changes saved
              </p>
            )}

            <div className="flex flex-wrap justify-end gap-3 border-t border-border pt-6">
              <Link
                to="/settings"
                className={buttonVariants({ variant: "outline" })}
              >
                Change password
              </Link>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Saving…" : "Save changes"}
              </Button>
            </div>
          </FieldGroup>
        </form>
      </div>

      {/* Asks for confirmation before removing the photo */}
      <ConfirmDialog
        open={showRemoveDialog}
        title="Remove your photo?"
        description="Your profile photo will be deleted permanently and your initials will be shown instead."
        confirmLabel="Remove"
        isLoading={isRemoving}
        onConfirm={confirmRemovePhoto}
        onCancel={() => setShowRemoveDialog(false)}
      />
    </div>
  );
}

export default function ProfilePage() {
  const { user } = useAuth();
  if (!user) return null;
  return <ProfileContent user={user} />;
}
