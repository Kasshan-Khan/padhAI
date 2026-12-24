import { useEffect } from 'react';
import { getUserId, useSession } from '../lib/session';
import { getStore, setStore } from '../lib/store';
import { accountHasCopy, startSync, turnOnSync } from '../lib/sync';
import { toast } from '../lib/toast';

const SyncEngine = () => {
  const { loggedIn } = useSession();
  const userId = loggedIn ? getUserId() : null;

  useEffect(() => {
    if (!userId) return undefined;
    accountHasCopy().then((found) => {
      if (!found || getUserId() !== userId || getStore('sync', null)) return;
      setStore('sync', { on: false, base: {} }); // ask once on each device
      toast('Your account has study data from another device.', { duration: 20_000, action: { label: 'Bring it here', run: turnOnSync } });
    }).catch(() => {});
    return startSync();
  }, [userId]);

  return null;
};

export default SyncEngine;
