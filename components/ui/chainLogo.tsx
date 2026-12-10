import Image from "next/image";
import { Chain } from "@/types/common";
import { cn } from "@/utils/tailwind";

const LOGOS: Record<Chain, string> = {
  [Chain.AVAIL]: "/images/AVAILsmall.png",
  [Chain.ETH]: "/images/ETHEREUMsmall.png",
  [Chain.BASE]: "/images/BASEsmall.png",
};

export function ChainLogo({
  chain,
  size = 20,
  className,
}: {
  chain: Chain;
  size?: number;
  className?: string;
}) {
  return (
    <Image
      src={LOGOS[chain]}
      alt=""
      width={size}
      height={size}
      style={{ width: size, height: size }}
      className={cn("shrink-0 rounded-full", className)}
    />
  );
}
