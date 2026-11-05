import heroImage from "@/assets/hero-analysis.jpg";
import { Button } from "@/components/ui/button";

export default function HeroSection() {
  const scrollToHowItWorks = () => {
    document
      .getElementById("how-it-works")
      ?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <section className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-6 py-16 lg:grid-cols-2 lg:gap-16 lg:py-24">
      <div>
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-primary">
          AI-powered CV analyzer
        </p>

        <h1 className="mt-6 text-4xl font-bold leading-[1.1] tracking-tight text-foreground sm:text-4xl lg:text-5xl">
          Understand your CV. Match it with the right job. Improve your chances.
        </h1>

        <p className="mt-6 max-w-xl text-base text-muted-foreground sm:text-lg">
          Upload your CV, paste a job description, and get a transparent
          compatibility score with matched skills, gaps and clear next steps.
        </p>

        <div className="mt-8 flex flex-wrap gap-4">
          <Button size="lg">Analyze My CV</Button>
          <Button size="lg" variant="outline" onClick={scrollToHowItWorks}>
            How It Works
          </Button>
        </div>
      </div>

      <div className="mx-auto w-full max-w-xl overflow-hidden rounded-3xl ring-1 ring-border lg:max-w-none">
        <img
          src={heroImage}
          alt="A CV being analyzed, with a compatibility score of 78"
          className="h-auto w-full"
        />
      </div>
    </section>
  );
}
