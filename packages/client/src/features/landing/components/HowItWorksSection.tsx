import SectionHeading from "./SectionHeading";

const steps = [
  { number: "01", title: "Upload CV" },
  { number: "02", title: "Add Job Description" },
  { number: "03", title: "AI Analysis" },
  { number: "04", title: "Improve Your CV" },
];

export default function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      className="mx-auto max-w-7xl scroll-mt-20 px-6 py-16 lg:py-24"
    >
      <SectionHeading
        eyebrow="How it works"
        title="Four steps to a stronger application"
      />

      <ol className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        {steps.map(({ number, title }) => (
          <li key={number} className="glass p-8">
            <span className="font-mono text-sm text-primary">{number}</span>
            <h3 className="mt-3 text-lg font-semibold text-foreground">
              {title}
            </h3>
          </li>
        ))}
      </ol>
    </section>
  );
}
