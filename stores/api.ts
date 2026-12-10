import { initApi } from "@/utils/common";
import { ApiPromise } from "avail-js-sdk";
import { create } from "zustand";

interface Api {
  api?: ApiPromise;
  isReady: boolean;
  setApi: (api: ApiPromise) => void;
  ensureConnection: () => Promise<void>;
}

/**
 * Shared across callers so concurrent ensureConnection() calls (providers,
 * claim, finality tracker, bridge hooks) reuse one connection attempt
 * instead of each opening its own websocket.
 */
let connecting: Promise<void> | null = null;

export const useApi = create<Api>((set, get) => ({
  api: undefined,
  isReady: false,
  setApi: (api) => set({ api }),
  ensureConnection: () => {
    const currentApi = get().api;
    if (currentApi?.isConnected) {
      set({ isReady: true });
      return Promise.resolve();
    }
    if (connecting) return connecting;

    connecting = (async () => {
      try {
        // A dropped ApiPromise keeps auto-reconnecting in the background.
        // Disconnect it explicitly so we never hold more than one socket.
        if (currentApi) {
          await currentApi.disconnect().catch(() => {});
        }

        const availApi = await initApi();

        // WsProvider reconnects on its own; only mirror its state here.
        // Ignore events from an instance that has since been replaced.
        availApi.on("connected", () => {
          if (get().api === availApi) set({ isReady: true });
        });
        availApi.on("disconnected", () => {
          if (get().api === availApi) set({ isReady: false });
        });

        set({ api: availApi, isReady: true });
      } catch (error) {
        console.error("API_INTIALIZATION_ERROR", error);
        set({ isReady: false });
        setTimeout(() => get().ensureConnection(), 5000);
      } finally {
        connecting = null;
      }
    })();

    return connecting;
  },
}));

/**
 * Live, connected Avail API. Read it from the store after connecting: an
 * `api` captured from a hook before the connection existed stays undefined.
 */
export async function getConnectedApi(): Promise<ApiPromise> {
  await useApi.getState().ensureConnection();
  const api = useApi.getState().api;
  if (!api?.isConnected) throw new Error("Couldn't connect to the Avail network");
  return api;
}
