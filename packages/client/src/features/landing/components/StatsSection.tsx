const stats = [
  { value: "12,400+", label: "CVs analysed" },
  { value: "86,000+", label: "Skills identified" },
  { value: "9,800+", label: "Job descriptions analysed" },
  { value: "+14%", label: "Avg. compatibility improvement" },
];

export default function StatsSection() {
  return (
    <section className="mx-auto max-w-7xl px-6 pb-16 lg:pb-24">
      <ul className="glass grid grid-cols-2 gap-8 p-8 lg:grid-cols-4">
        {stats.map(({ value, label }) => (
          <li key={label}>
            <p className="font-mono text-3xl text-foreground sm:text-4xl">
              {value}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">{label}</p>
          </li>
        ))}
      </ul>

      <p className="mt-4 text-center font-mono text-xs text-muted-foreground">
        Demo placeholder statistics — not real data.
      </p>
    </section>
  );
}
