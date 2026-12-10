import { useEffect, useState } from 'react';

import { useMetaMaskContext } from './MetamaskContext';
import { useRequest } from './useRequest';
import { GetSnapsResponse } from './types';
import { defaultSnapOrigin } from '.';

/**
 * A Hook to retrieve useful data from MetaMask.
 * @returns The informations.
 */
export const useMetaMask = () => {
  const { provider, setInstalledSnap, installedSnap } = useMetaMaskContext();
  const request = useRequest();

  const [metamaskInstalled, setMetamaskInstalled] = useState(false);

  useEffect(() => {
    const detectMetaMask = () => {
      if (typeof window === 'undefined') {
        return;
      }
      
      const { ethereum } = window;
      const isMetaMaskInstalled = Boolean(ethereum && ethereum.isMetaMask);
      setMetamaskInstalled(isMetaMaskInstalled);
    };

    detectMetaMask();
  }, [])

  const snapsDetected = provider !== null;


  /**
   * Detect if MetaMask is installed.
   */
  const detectMetaMask = () => {
    const { ethereum } = window;
    return Boolean(ethereum && ethereum.isMetaMask);
  };

  /**
   * Get the Snap informations from MetaMask.
   */
  const getSnap = async () => {
    const snaps = (await request({
      method: 'wallet_getSnaps',
    })) as GetSnapsResponse;

    setInstalledSnap(snaps[defaultSnapOrigin] ?? null);
  };

  useEffect(() => {
    const detect = async () => {
      if (provider) {
        await detectMetaMask();
        await getSnap();
      }
    };

    detect().catch(console.error);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [provider]);

  return { snapsDetected, installedSnap, getSnap, detectMetaMask, metamaskInstalled };
};
