import { z } from "zod";

export const profileSchema = z.object({
  firstName: z.string().trim().min(1, "First name is required"),
  lastName: z.string().trim().min(1, "Last name is required"),
  dob: z
    .string()
    .refine(
      (value) => value === "" || new Date(value) <= new Date(),
      "Date of birth cannot be in the future",
    ),
  gender: z.enum(["", "MALE", "FEMALE"]),
});

export type ProfileFormValues = z.infer<typeof profileSchema>;
