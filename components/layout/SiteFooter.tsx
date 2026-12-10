const LINKS = [
  { label: "Docs", href: "https://docs.availproject.org/" },
  {
    label: "FAQ",
    href: "https://avail-project.notion.site/Avail-Bridge-FAQs-13de67c666dd800ea9b9fd4d8935bd94",
  },
  { label: "Support", href: "https://discord.com/invite/AvailProject" },
  { label: "Terms", href: "https://avail-project.notion.site/" },
  {
    label: "Privacy",
    href: "https://www.notion.so/avail-project/Privacy-Policy-e5f47df2f3a64055a7966bbaabe9a2eb",
  },
];

const SOCIALS = [
  { label: "X", href: "https://twitter.com/AvailProject" },
  { label: "Discord", href: "https://discord.gg/AvailProject" },
  { label: "GitHub", href: "https://github.com/availproject" },
];

export function SiteFooter() {
  return (
    <footer className="mx-auto w-full max-w-6xl px-4 pb-8 pt-16 text-xs text-bridge-muted sm:px-6">
      <div className="flex flex-col gap-4 border-t border-white/[0.06] pt-6 sm:flex-row sm:items-center sm:justify-between">
        <p>
          © {new Date().getFullYear()} Avail Project. Bridge between Avail,
          Ethereum and Base.
        </p>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-5 gap-y-2">
          {[...LINKS, ...SOCIALS].map((link) => (
            <a
              key={link.label}
              href={link.href}
              target="_blank"
              rel="noopener noreferrer"
              className="transition-colors hover:text-white"
            >
              {link.label}
            </a>
          ))}
        </nav>
      </div>
      <details className="mt-4 max-w-3xl">
        <summary className="cursor-pointer select-none hover:text-white">
          Price data disclaimer
        </summary>
        <p className="mt-2 leading-relaxed">
          Price data is provided by third parties (
          <a href="https://coinmarketcap.com/terms/" className="underline" target="_blank" rel="noopener noreferrer">
            CoinMarketCap
          </a>
          ,{" "}
          <a href="https://www.coingecko.com/en/terms" className="underline" target="_blank" rel="noopener noreferrer">
            CoinGecko
          </a>
          ) and is subject to their terms. AVAIL (the &quot;Company&quot;)
          does not warrant its accuracy, completeness or reliability, and
          assumes no responsibility for the third parties&apos; terms or
          practices. Your use of this content is at your own risk.
        </p>
      </details>
    </footer>
  );
}
