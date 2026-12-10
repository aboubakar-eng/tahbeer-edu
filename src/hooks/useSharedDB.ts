import { useState, useEffect, useRef } from 'react';
import { apiFetch } from '../utils/api';
import { io as socketIO } from 'socket.io-client';
import {
  getLocalCacheForCollection,
  setLocalCacheForCollection,
  enqueuePendingMutation,
  getPendingCountForCollection,
  processPendingSyncQueue
} from '../services/offlineSyncQueue';
import {
  isCloudWebMode,
  saveCollectionDirectToCloud
} from '../services/cloudDirectSync';
import { isComplexActive } from '../utils/complexManager';
import { markManyDirty } from '../services/dirtyQueue';
import { getStoredServerUrl } from '../utils/localAuth';

const serverUrl = typeof window !== 'undefined' ? getStoredServerUrl() : '';
const socket = serverUrl 
  ? socketIO(serverUrl, { transports: ['websocket', 'polling'] })
  : socketIO({ transports: ['websocket', 'polling'] });

export function useSharedDB<T extends { id: string }>(collection: string, defaultSamples: T[]) {
  // Synchronous cache hydration: instant render from device memory without waiting for server
  const [data, setData] = useState<T[]>(() => {
    const cached = getLocalCacheForCollection<T>(collection);
    if (cached && Array.isArray(cached) && cached.length > 0) {
      return cached;
    }
    return defaultSamples;
  });

  const [loading, setLoading] = useState(() => {
    const cached = getLocalCacheForCollection<T>(collection);
    return !(cached && Array.isArray(cached) && cached.length > 0);
  });
  
  // Dirty Tracking: Keep track of the last successfully synced snapshot
  const lastKnownSnapshot = useRef<Map<string, T>>(new Map());
  const latestDataRef = useRef<T[]>(data);
  useEffect(() => {
    latestDataRef.current = data;
  }, [data]);

  // Initial Load & Auto-Retry Engine setup
  useEffect(() => {
    let mounted = true;
    
    // Check injected SSR data
    const injectedAppScript = document.getElementById('injected-app-data');
    let injectedData = null;
    if (injectedAppScript && injectedAppScript.textContent) {
      try {
        const fullInjected = JSON.parse(injectedAppScript.textContent);
        if (fullInjected && fullInjected[collection]) {
          injectedData = fullInjected[collection];
        }
      } catch (e) {
        console.warn('Failed to parse injected app data', e);
      }
    }

    // Ensure lastKnownSnapshot is initialized from local cache immediately
    const initialCache = getLocalCacheForCollection<T>(collection) || injectedData || defaultSamples;
    if (initialCache && Array.isArray(initialCache)) {
      lastKnownSnapshot.current = new Map(initialCache.map((item: any) => [String(item.id), item]));
      latestDataRef.current = initialCache;
    }
    
    const fetchFromServer = async () => {
      try {
        // 🔒 PUSH BEFORE PULL SHIELD: Process unsynced local mutations first
        if (getPendingCountForCollection(collection) > 0) {
          await processPendingSyncQueue();
        }

        const token = localStorage.getItem('sms_auth_token');
        const res = await apiFetch(`/api/data/${collection}`, {
          headers: {
            ...(token ? { 'Authorization': `Bearer ${token}` } : {})
          }
        });

        if (res.ok) {
          const serverData = await res.json();
          if (serverData && Array.isArray(serverData)) {
            if (mounted) {
              // For archives, merge any non-deleted local archives not yet on server so an archive never vanishes
              let mergedServerData: T[] = serverData;
              if (collection === 'archives') {
                const localCached = getLocalCacheForCollection<T>('archives') || [];
                const srvIds = new Set(serverData.map((item: any) => String(item.id)));
                const missingLocal = localCached.filter((item: any) => item && item.id && !item.isDeleted && !srvIds.has(String(item.id)));
                if (missingLocal.length > 0) {
                  mergedServerData = [...missingLocal, ...serverData];
                  // Push missing local archives back to server automatically
                  apiFetch('/api/data/archives', {
                    method: 'PATCH',
                    headers: {
                      'Content-Type': 'application/json',
                      ...(token ? { 'Authorization': `Bearer ${token}` } : {})
                    },
                    body: JSON.stringify({ upserts: missingLocal, deletes: [] })
                  }).catch(() => {});
                }
              }

              lastKnownSnapshot.current = new Map(mergedServerData.map((item: any) => [String(item.id), item]));
              latestDataRef.current = mergedServerData;
              setData(mergedServerData);
              setLocalCacheForCollection(collection, mergedServerData);
              setLoading(false);
            }
            return;
          }

          // Server responded 200 OK with null: the JSON file does not exist on the server yet (e.g. after ephemeral container restart)
          if (serverData === null) {
            const cached = getLocalCacheForCollection<T>(collection);
            const validCached = Array.isArray(cached)
              ? cached.filter((item: any) => item && item.id && item.isDeleted !== true)
              : [];
            if (validCached.length > 0) {
              if (mounted) {
                lastKnownSnapshot.current = new Map(validCached.map((item: any) => [String(item.id), item]));
                latestDataRef.current = validCached;
                setData(validCached);
                setLoading(false);
              }
              apiFetch(`/api/data/${collection}`, {
                method: 'PATCH',
                headers: {
                  'Content-Type': 'application/json',
                  ...(token ? { 'Authorization': `Bearer ${token}` } : {})
                },
                body: JSON.stringify({ upserts: validCached, deletes: [] })
              }).catch(() => {});
              return;
            }
          }
        }

        // If server responded with error or not ok, maintain local cache
        if (mounted) {
          const cached = getLocalCacheForCollection<T>(collection);
          if (cached && Array.isArray(cached) && cached.length > 0) {
            latestDataRef.current = cached;
            setData(cached);
          } else {
            latestDataRef.current = defaultSamples;
            setData(defaultSamples);
            setLocalCacheForCollection(collection, defaultSamples);
          }
          setLoading(false);
        }
      } catch (err) {
        console.warn(`[Offline Mode] Failed to fetch ${collection} from server, keeping local cache`, err);
        if (mounted) {
          const cached = getLocalCacheForCollection<T>(collection);
          if (cached && Array.isArray(cached) && cached.length > 0) {
            latestDataRef.current = cached;
            setData(cached);
          } else {
            latestDataRef.current = defaultSamples;
            setData(defaultSamples);
          }
          setLoading(false);
        }
      }
    };

    if (injectedData) {
      lastKnownSnapshot.current = new Map(injectedData.map((item: any) => [String(item.id), item]));
      latestDataRef.current = injectedData;
      setData(injectedData);
      setLocalCacheForCollection(collection, injectedData);
      setLoading(false);
      fetchFromServer();
    } else {
      fetchFromServer();
    }
    
    // Auto-retry timer every 3.5 seconds to flush queued local changes to server when online
    const autoRetryInterval = setInterval(() => {
      if (getPendingCountForCollection(collection) > 0) {
        processPendingSyncQueue().then(res => {
          if (res.processed > 0 && res.remaining === 0) {
            fetchFromServer();
          }
        }).catch(() => {});
      }
    }, 3500);

    const handleOnline = () => {
      processPendingSyncQueue().then(() => fetchFromServer()).catch(() => {});
    };

    const handleLoginSuccess = () => {
      if (mounted) {
         setLoading(true);
         processPendingSyncQueue().then(() => fetchFromServer()).catch(() => {});
      }
    };
    
    window.addEventListener('online', handleOnline);
    window.addEventListener('sms-login-success', handleLoginSuccess);
    window.addEventListener('sms-complex-activated', handleLoginSuccess);

    return () => {
      mounted = false;
      clearInterval(autoRetryInterval);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('sms-login-success', handleLoginSuccess);
      window.removeEventListener('sms-complex-activated', handleLoginSuccess);
    };
  }, [collection]);

  const saveData = async (newDataOrUpdater: T[] | ((prev: T[]) => T[])) => {
    const baseData = latestDataRef.current;
    const newData = typeof newDataOrUpdater === 'function'
      ? (newDataOrUpdater as (prev: T[]) => T[])(baseData)
      : newDataOrUpdater;

    // 1) Identify what changed
    const currentMap = lastKnownSnapshot.current;
    const newMap = new Map<string, T>();
    const upserts: T[] = [];
    const isCloud = isCloudWebMode() && isComplexActive();
    
    const finalNewData = newData.map((item) => {
      const id = String(item.id);
      newMap.set(id, item);
      
      const oldItem = currentMap.get(id);
      // Compare using JSON.stringify for deep change detection
      if (!oldItem || JSON.stringify(oldItem) !== JSON.stringify(item)) {
        const updatedItem = { ...item, syncStatus: isCloud ? 'synced' : 'pending' };
        upserts.push(updatedItem as unknown as T);
        newMap.set(id, updatedItem as unknown as T);
        return updatedItem as unknown as T;
      }
      return item;
    });

    const deletes: string[] = [];
    if (collection !== 'archives') {
      for (const oldId of currentMap.keys()) {
        if (!newMap.has(oldId)) {
          deletes.push(oldId);
        }
      }
    } else {
      // For archives, only delete if explicitly marked isDeleted: true
      for (const item of finalNewData) {
        if ((item as any)?.isDeleted === true && item?.id) {
          deletes.push(String(item.id));
        }
      }
    }

    if (upserts.length === 0 && deletes.length === 0) {
      // Idempotent block: No actual change detected
      latestDataRef.current = finalNewData;
      setData(finalNewData);
      return;
    }

    // 2) UI & Local Cache updated IMMEDIATELY
    latestDataRef.current = finalNewData;
    setData(finalNewData);
    setLocalCacheForCollection(collection, finalNewData);

    // Track dirty items for manual end-of-shift cloud push
    const dirtyItems: { id: string; op?: 'upsert' | 'delete' }[] = [
      ...upserts.map(u => ({ id: String(u.id), op: 'upsert' as const })),
      ...deletes.map(d => ({ id: String(d), op: 'delete' as const }))
    ];
    markManyDirty(collection, dirtyItems);

    // 3) Direct Sync with Central Server via delta PATCH (with verification & retry)
    try {
      const token = localStorage.getItem('sms_auth_token');
      const requestBody = JSON.stringify({
        upserts,
        deletes,
        ...(collection === 'archives' && deletes.length > 0 ? { explicitArchiveDelete: true } : {})
      });

      let res = await apiFetch(`/api/data/${collection}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        },
        body: requestBody
      });

      // Retry once after 600ms if server returned a non-ok status
      if (!res.ok) {
        await new Promise((r) => setTimeout(r, 600));
        res = await apiFetch(`/api/data/${collection}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { 'Authorization': `Bearer ${token}` } : {})
          },
          body: requestBody
        });
      }
      
      if (res.ok) {
        lastKnownSnapshot.current = newMap;
      } else {
        let errText = 'تعذر حفظ البيانات في الخادم المركزي.';
        try {
          const errJson = await res.clone().json();
          if (errJson?.error) errText = errJson.error;
        } catch (e) {}

        console.error(`[Central Sync Error] Server returned non-ok status ${res.status} for ${collection}:`, errText);
        enqueuePendingMutation(collection, upserts, deletes);

        if (typeof window !== 'undefined' && localStorage.getItem('sms_logged_in_user')) {
          window.dispatchEvent(new CustomEvent('sms-server-save-error', {
            detail: {
              collection,
              status: res.status,
              message: errText
            }
          }));
        }
      }
    } catch (err: any) {
      console.error(`[Central Sync Error] Server update failed for ${collection}:`, err);
      enqueuePendingMutation(collection, upserts, deletes);

      if (typeof window !== 'undefined' && localStorage.getItem('sms_logged_in_user')) {
        window.dispatchEvent(new CustomEvent('sms-server-save-error', {
          detail: {
            collection,
            status: 503,
            message: err?.message || 'تعذر الاتصال بالخادم المركزي لحفظ البيانات.'
          }
        }));
      }
    }
  };

  useEffect(() => {
    const handleDbUpdate = (msg: { collection: string, data: T[] }) => {
      if (msg.collection === collection && Array.isArray(msg.data)) {
        lastKnownSnapshot.current = new Map(msg.data.map((item: any) => [String(item.id), item]));
        latestDataRef.current = msg.data;
        setData(msg.data);
        setLocalCacheForCollection(collection, msg.data);
      }
    };
    
    const handleDbUpdateDelta = (msg: { collection: string, upserts: T[], deletes: string[] }) => {
      if (msg.collection === collection) {
        setData(prevData => {
          const currentMap = new Map(prevData.map((item: any) => [String(item.id), item]));
          
          if (Array.isArray(msg.upserts)) {
            for (const u of msg.upserts) {
              currentMap.set(String(u.id), u);
            }
          }
          if (Array.isArray(msg.deletes)) {
            for (const d of msg.deletes) {
              currentMap.delete(d);
            }
          }
          
          const nextData = Array.from(currentMap.values());
          lastKnownSnapshot.current = new Map(nextData.map((item: any) => [String(item.id), item]));
          latestDataRef.current = nextData;
          setLocalCacheForCollection(collection, nextData);
          return nextData;
        });
      }
    };

    socket.on('db-update', handleDbUpdate);
    socket.on('db-update-delta', handleDbUpdateDelta);
    
    return () => {
      socket.off('db-update', handleDbUpdate);
      socket.off('db-update-delta', handleDbUpdateDelta);
    };
  }, [collection]);

  return { data, setData: saveData, loading };
}
