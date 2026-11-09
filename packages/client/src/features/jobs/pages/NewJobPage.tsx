import FormTextField from "@/components/common/FormTextField";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { zodResolver } from "@hookform/resolvers/zod";
import { isAxiosError } from "axios";
import type { KeyboardEvent } from "react";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router";
import SkillChip from "../components/SkillChip";
import { useCreateJob } from "../hooks/useJobs";
import { jobSchema, type JobFormValues } from "../schemas/job.schema";

const MAX_SKILLS = 30; // the same limit as the server

export default function NewJobPage() {
  const navigate = useNavigate();
  const create = useCreateJob();

  // The skills are kept here, next to the form
  const [skills, setSkills] = useState<string[]>([]);
  const [skillInput, setSkillInput] = useState("");

  const {
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<JobFormValues>({
    resolver: zodResolver(jobSchema),
    defaultValues: { title: "", company: "", location: "", description: "" },
  });

  const addSkill = () => {
    const skill = skillInput.trim();
    if (!skill || skills.length >= MAX_SKILLS) return;

    // Ignore a skill that is already in the list (upper/lower case does not matter)
    const exists = skills.some(
      (item) => item.toLowerCase() === skill.toLowerCase(),
    );
    if (!exists) setSkills([...skills, skill]);

    setSkillInput("");
  };

  // Enter adds the skill and does not submit the form
  const handleSkillKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      addSkill();
    }
  };

  // Builds the submit function. With analyzeAfter, we go to the Analyze page.
  const submit = (analyzeAfter: boolean) =>
    handleSubmit(async (values) => {
      try {
        const job = await create.mutateAsync({
          title: values.title,
          company: values.company || undefined,
          location: values.location || undefined,
          description: values.description,
          requiredSkills: skills,
        });
        navigate(analyzeAfter ? `/analyze?jobId=${job.id}` : "/jobs");
      } catch (error) {
        const invalid = isAxiosError(error) && error.response?.status === 400;
        setError("root", {
          message: invalid
            ? "Some fields are not valid. Please check them and try again."
            : "Could not save the job description. Please try again.",
        });
      }
    });

  return (
    <div className="mx-auto max-w-3xl">
      <p className="eyebrow">Targets</p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight">
        Add job description
      </h1>
      <p className="mt-1 text-muted-foreground">
        Paste the full posting for the most accurate analysis.
      </p>

      <div className="glass mt-6 p-6 sm:p-8">
        <form onSubmit={submit(false)} noValidate>
          <FieldGroup>
            <FormTextField control={control} name="title" label="Job title" />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormTextField
                control={control}
                name="company"
                label="Company (optional)"
              />
              <FormTextField
                control={control}
                name="location"
                label="Location (optional)"
              />
            </div>

            <Controller
              control={control}
              name="description"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="description">Job description</FieldLabel>
                  <textarea
                    {...field}
                    id="description"
                    rows={12}
                    placeholder="Paste the complete job description here…"
                    aria-invalid={fieldState.invalid}
                    className="min-h-48 w-full resize-y rounded-lg border border-input bg-transparent px-3 py-2 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                  />
                  {fieldState.invalid && (
                    <FieldError errors={[fieldState.error]} />
                  )}
                </Field>
              )}
            />

            {/* Required skills */}
            <Field>
              <FieldLabel htmlFor="skill">
                Required skills (optional)
              </FieldLabel>
              <div className="flex gap-2">
                <Input
                  id="skill"
                  value={skillInput}
                  maxLength={60}
                  placeholder="e.g. PostgreSQL"
                  onChange={(event) => setSkillInput(event.target.value)}
                  onKeyDown={handleSkillKeyDown}
                />
                <Button type="button" variant="outline" onClick={addSkill}>
                  Add
                </Button>
              </div>
              {skills.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {skills.map((skill) => (
                    <SkillChip
                      key={skill}
                      label={skill}
                      onRemove={() =>
                        setSkills(skills.filter((item) => item !== skill))
                      }
                    />
                  ))}
                </div>
              )}
            </Field>

            {errors.root && (
              <p role="alert" className="text-sm text-destructive">
                {errors.root.message}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-end gap-3 border-t border-border pt-6">
              <Link to="/jobs" className={buttonVariants({ variant: "ghost" })}>
                Cancel
              </Link>
              <Button type="submit" variant="outline" disabled={isSubmitting}>
                Save job
              </Button>
              <Button
                type="button"
                disabled={isSubmitting}
                onClick={submit(true)}
              >
                Save &amp; analyze
              </Button>
            </div>
          </FieldGroup>
        </form>
      </div>
    </div>
  );
}
