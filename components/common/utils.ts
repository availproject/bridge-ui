import { appConfig } from "@/config/default";
import { Chain } from "@/types/common";

export const chainToChainId = (chain: Chain) => {
  switch (chain) {
    case Chain.ETH:
      return appConfig.networks.ethereum.id;
    case Chain.BASE:
      return appConfig.networks.base.id;
    default:
      throw new Error(`Unsupported chain: ${chain}`);
  }
};

export const chainToAddresses = (chain: Chain) => {
  switch (chain) {
    case Chain.ETH:
      return {
        tokenAddress: appConfig.contracts.ethereum.availToken,
        bridgeAddress: appConfig.contracts.ethereum.bridge,
      };
    case Chain.BASE:
      return { tokenAddress: appConfig.contracts.base.availToken };
    default:
      throw new Error(`Unsupported chain: ${chain}`);
  }
};
