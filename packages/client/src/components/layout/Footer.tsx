const links = [
  { label: "About", href: "#" },
  { label: "Features", href: "#features" },
  { label: "Privacy", href: "#" },
  { label: "Contact", href: "#" },
];

const currentYear = new Date().getFullYear();

export default function Footer() {
  return (
    <footer className="border-t border-border">
      <div className="mx-auto flex max-w-7xl flex-col items-center gap-4 px-6 py-8 text-sm text-muted-foreground md:flex-row md:justify-between">
        <nav className="flex gap-6">
          {links.map(({ label, href }) => (
            <a key={label} href={href} className="hover:text-foreground">
              {label}
            </a>
          ))}
        </nav>
        <p>© {currentYear} AI Analyzer. Final-year project.</p>
      </div>
    </footer>
  );
}
