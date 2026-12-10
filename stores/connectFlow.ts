import { create } from "zustand";

/** "intro" explains the two-wallet setup; the others are wallet pickers. */
export type ConnectStep = "intro" | "avail" | "evm";

interface ConnectFlowStore {
  isOpen: boolean;
  step: ConnectStep;
  /** Open the connect flow, optionally straight at one wallet. */
  openFlow: (step?: ConnectStep) => void;
  setStep: (step: ConnectStep) => void;
  close: () => void;
}

export const useConnectFlow = create<ConnectFlowStore>((set) => ({
  isOpen: false,
  step: "intro",
  openFlow: (step = "intro") => set({ isOpen: true, step }),
  setStep: (step) => set({ step }),
  close: () => set({ isOpen: false }),
}));
