import BigNumber from "bignumber.js";
import { useCommonStore } from "@/stores/common";
import { Chain } from "@/types/common";
import { validAddress } from "@/utils/common";
import { useBalanceQuery } from "@/hooks/queries/useBalanceQuery";
import { AVAIL_FEE_RESERVE, chainName } from "@/components/bridge/routes";
import { useBridgeWallets, useRecipient } from "./useBridgeWallets";

export type FormAction =
  | { kind: "connect"; chain?: Chain }
  | { kind: "review" }
  | { kind: "none" };

/**
 * What the main button should say and do for the current form, checked in
 * the order a user would fix things.
 */
export function useBridgeFormState() {
  const { fromChain, toChain, fromAmount } = useCommonStore();
  const { addressFor } = useBridgeWallets();
  const { recipient } = useRecipient();
  const sender = addressFor(fromChain);
  const balance = useBalanceQuery(fromChain, sender);

  const amount = new BigNumber(fromAmount || NaN);
  const reserve = fromChain === Chain.AVAIL ? AVAIL_FEE_RESERVE : 0;

  const result = (label: string, action: FormAction = { kind: "none" }) => ({
    label,
    action,
    isDisabled: action.kind === "none",
    sender,
    recipient,
  });

  if (!sender && !recipient) {
    return result("Connect wallets", { kind: "connect" });
  }
  if (!sender) {
    return result(`Connect ${chainName(fromChain)} wallet`, {
      kind: "connect",
      chain: fromChain,
    });
  }
  // Step through both wallets before anything else, like a stepper. A typed
  // recipient address counts as the destination being set.
  if (!recipient) {
    return result(`Connect ${chainName(toChain)} wallet`, {
      kind: "connect",
      chain: toChain,
    });
  }
  if (!amount.isFinite() || amount.lte(0)) {
    return result("Enter an amount");
  }
  if (balance.isPending) {
    return result("Fetching balance…");
  }
  if (balance.isError) {
    return result("Couldn't fetch balance");
  }
  if (amount.plus(reserve).gt(balance.data)) {
    return result(
      reserve > 0 && amount.lte(balance.data)
        ? `Keep ${reserve} AVAIL for fees`
        : "Insufficient balance",
    );
  }
  if (!validAddress(recipient, toChain)) {
    return result("Invalid recipient address");
  }
  return result("Review transfer", { kind: "review" });
}
