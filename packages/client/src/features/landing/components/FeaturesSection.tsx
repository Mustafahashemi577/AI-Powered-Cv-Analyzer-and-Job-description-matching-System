import type { LucideIcon } from "lucide-react";
import {
  ChartColumn,
  Download,
  FileSearch,
  History,
  Lightbulb,
  Target,
} from "lucide-react";
import SectionHeading from "./SectionHeading";

type Feature = {
  icon: LucideIcon;
  title: string;
  description: string;
};

const features: Feature[] = [
  {
    icon: FileSearch,
    title: "AI CV Analysis",
    description:
      "Extracts education, experience, skills and projects from PDF or DOCX.",
  },
  {
    icon: Target,
    title: "Job Compatibility Matching",
    description:
      "Scores your CV against any job description across five dimensions.",
  },
  {
    icon: ChartColumn,
    title: "Skill Gap Detection",
    description:
      "Highlights required skills that are missing or weakly represented.",
  },
  {
    icon: Lightbulb,
    title: "Personalised Recommendations",
    description:
      "Actionable, section-specific suggestions — never invented facts.",
  },
  {
    icon: History,
    title: "Analysis History",
    description: "Track how your scores change as you improve your CV.",
  },
  {
    icon: Download,
    title: "Downloadable Reports",
    description:
      "Export a full analysis report to share with supervisors or mentors.",
  },
];

export default function FeaturesSection() {
  return (
    <section
      id="features"
      className="mx-auto max-w-7xl scroll-mt-20 px-6 py-16 lg:py-24"
    >
      <SectionHeading
        eyebrow="Features"
        title="Everything you need to tailor a CV"
      />

      <ul className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        {features.map(({ icon: Icon, title, description }) => (
          <li key={title} className="glass p-8">
            <span className="grid size-12 place-items-center rounded-xl bg-primary/10 ring-1 ring-primary/20">
              <Icon className="size-5 text-primary" aria-hidden />
            </span>
            <h3 className="mt-6 text-lg font-semibold text-foreground">
              {title}
            </h3>
            <p className="mt-2 text-muted-foreground">{description}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
