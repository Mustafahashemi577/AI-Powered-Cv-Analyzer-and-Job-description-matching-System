import type { User } from "@/features/auth/api/auth.api";
import { cn } from "@/lib/utils";

type AvatarProps = {
  user: Pick<User, "firstName" | "lastName" | "imageUrl">;
  className?: string;
};

export default function Avatar({ user, className }: AvatarProps) {
  if (user.imageUrl) {
    return (
      <img
        src={user.imageUrl}
        alt=""
        className={cn("size-10 shrink-0 rounded-full object-cover", className)}
      />
    );
  }

  const initials = `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`;

  return (
    <span
      className={cn(
        "grid size-10 shrink-0 place-items-center rounded-full bg-primary/10 text-sm font-medium uppercase text-primary",
        className,
      )}
    >
      {initials}
    </span>
  );
}
