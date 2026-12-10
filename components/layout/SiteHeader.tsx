import Image from "next/image";
import Link from "next/link";
import { WalletsMenu } from "@/components/wallets/WalletButtons";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-bridge-bg/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link href="/" aria-label="Avail Bridge home" className="flex shrink-0 items-center gap-2.5">
          <Image
            src="/images/avail-wordmark.png"
            alt="Avail"
            width={222}
            height={72}
            priority
            className="h-7 w-auto"
          />
          <span className="border-l border-white/15 pl-2.5 text-[15px] text-white/70">
            Bridge
          </span>
        </Link>
        <WalletsMenu />
      </div>
    </header>
  );
}
