export default function ScoreRing({ score }: { score: number }) {
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  // The part of the circle that stays empty
  const offset = circumference * (1 - Math.min(100, Math.max(0, score)) / 100);

  return (
    <div
      className="relative size-48"
      role="img"
      aria-label={`Overall score: ${score} out of 100`}
    >
      <svg viewBox="0 0 120 120" className="size-full -rotate-90" aria-hidden>
        <circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          strokeWidth="10"
          className="stroke-muted"
        />
        <circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="stroke-primary transition-all duration-700"
        />
      </svg>

      <div className="absolute inset-0 grid place-content-center text-center">
        <p className="text-5xl font-light">{score}</p>
        <p className="font-mono text-xs text-muted-foreground">/ 100</p>
        <p className="eyebrow mt-1">Overall</p>
      </div>
    </div>
  );
}
