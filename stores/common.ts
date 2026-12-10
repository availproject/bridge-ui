import { Chain } from "@/types/common";
import { isChainPairAllowed } from "@/components/bridge/routes";
import { create } from "zustand";

/** Which screen the bridge card is showing. */
export type BridgeView = "bridge" | "review" | "progress" | "activity";

interface ErrorState {
  isOpen: boolean;
  error: Error | string | null;
  /** True when the failure happened while claiming, so funds are not at risk. */
  isClaim: boolean;
}

interface CommonStore {
  fromChain: Chain;
  toChain: Chain;
  /** Pick a chain for one side, swapping or correcting the other side so
   * the pair is always a supported route. */
  selectChain: (side: "from" | "to", chain: Chain) => void;
  swapChains: () => void;
  fromAmount: string;
  setFromAmount: (fromAmount: string) => void;
  /** Recipient typed by the user. Unset = the connected destination wallet. */
  customRecipient: string | undefined;
  setCustomRecipient: (address: string | undefined) => void;

  view: BridgeView;
  setView: (view: BridgeView) => void;
  /** Source tx hash of the transfer shown on the progress screen. */
  progressHash: string | null;
  showProgress: (hash: string) => void;

  errorDialog: ErrorState;
  showError: (error: unknown, options?: { isClaim?: boolean }) => void;
  closeError: () => void;

  signatures: string;
  setSignatures: (text: string) => void;
}

export const useCommonStore = create<CommonStore>((set) => ({
  fromChain: Chain.AVAIL,
  toChain: Chain.ETH,
  selectChain: (side, chain) =>
    set(({ fromChain, toChain }) => {
      let from = side === "from" ? chain : fromChain;
      let to = side === "to" ? chain : toChain;
      if (from === to) {
        // Picking the other side's chain swaps the pair.
        [from, to] = side === "from" ? [chain, fromChain] : [toChain, chain];
      }
      if (!isChainPairAllowed(from, to)) {
        if (side === "from") to = from === Chain.ETH ? Chain.AVAIL : Chain.ETH;
        else from = to === Chain.ETH ? Chain.AVAIL : Chain.ETH;
      }
      const toChanged = to !== toChain;
      return {
        fromChain: from,
        toChain: to,
        ...(toChanged && { customRecipient: undefined }),
      };
    }),
  swapChains: () =>
    set(({ fromChain, toChain }) => ({
      fromChain: toChain,
      toChain: fromChain,
      customRecipient: undefined,
    })),
  fromAmount: "",
  setFromAmount: (fromAmount) => set({ fromAmount }),
  customRecipient: undefined,
  setCustomRecipient: (customRecipient) => set({ customRecipient }),

  view: "bridge",
  setView: (view) => set({ view }),
  progressHash: null,
  showProgress: (hash) => set({ progressHash: hash, view: "progress" }),

  errorDialog: { isOpen: false, error: null, isClaim: false },
  showError: (error, options) =>
    set({
      errorDialog: {
        isOpen: true,
        error:
          error instanceof Error || typeof error === "string"
            ? error
            : String(error),
        isClaim: options?.isClaim ?? false,
      },
    }),
  closeError: () =>
    set((state) => ({ errorDialog: { ...state.errorDialog, isOpen: false } })),

  signatures: "",
  setSignatures: (signatures) => set({ signatures }),
}));
