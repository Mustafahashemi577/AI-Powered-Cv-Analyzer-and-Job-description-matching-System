export default function ComingSoonPage({ title }: { title: string }) {
  return (
    <div>
      <p className="eyebrow">{title}</p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight">
        Coming soon
      </h1>
      <p className="mt-2 text-muted-foreground">
        This page will be built in a later step.
      </p>
    </div>
  );
}
