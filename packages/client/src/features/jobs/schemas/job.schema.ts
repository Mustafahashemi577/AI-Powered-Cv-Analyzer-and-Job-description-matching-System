import { z } from "zod";

export const jobSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Job title is required")
    .max(150, "Job title must be at most 150 characters"),
  company: z.string().trim().max(150, "Company must be at most 150 characters"),
  location: z
    .string()
    .trim()
    .max(150, "Location must be at most 150 characters"),
  description: z
    .string()
    .trim()
    .min(30, "Please paste the full job description (at least 30 characters)")
    .max(10000, "The job description is too long (10,000 characters at most)"),
});

export type JobFormValues = z.infer<typeof jobSchema>;
