import { firestore } from '../firebase/firebase';
import { collection, addDoc, doc, setDoc, getDocs } from 'firebase/firestore';
import { auth } from '../firebaseConfig';
import { showToast } from '../utils/toast';
import { FarmerProfile } from '../types/FarmerTypes';
import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import { ENV } from '../config/env';

type Stats = {
  activeFarmers: number;
  pendingVisits: number;
  completedVisits: number;
  totalFarmers: number;
  thisMonthVisits: number;
};

const OFFLINE_FARMERS_KEY = '@offline_farmers';
const COLLECTION = 'farmers';
const BACKEND_URL = ENV?.BACKEND_URL ?? '';

async function postToBackendIfConfigured(farmer: any): Promise<boolean> {
  if (!BACKEND_URL) return false;
  try {
    const res = await fetch(`${BACKEND_URL.replace(/\/$/, '')}/api/farmers`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(farmer),
    });
    return res.ok;
  } catch (err) {
    console.warn('Backend post failed', err);
    return false;
  }
}

async function attemptSync(farmerData: Partial<FarmerProfile>, tempId: string) {
  const TIMEOUT_MS = 3000;
  try {
    const isConnected = (await NetInfo.fetch()).isConnected;
    if (!isConnected) return;

    const sentToBackend = await postToBackendIfConfigured({
      ...farmerData,
      agentId: auth.currentUser?.uid,
    });

    if (sentToBackend) {
      await AsyncStorage.removeItem(`${OFFLINE_FARMERS_KEY}_${tempId}`);
      showToast.success('Synced with backend');
      return;
    }

    const syncPromise = new Promise(async (resolve, reject) => {
      try {
        const farmersRef = collection(firestore, COLLECTION);
        const farmerWithMeta = {
          ...farmerData,
          agentId: auth.currentUser?.uid,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          status: 'active',
          syncStatus: 'synced',
        };
        await addDoc(farmersRef, farmerWithMeta);
        resolve(true);
      } catch (error) {
        reject(error);
      }
    });

    await Promise.race([
      syncPromise,
      new Promise((_, reject) => setTimeout(() => reject('timeout'), TIMEOUT_MS)),
    ]);

    await AsyncStorage.removeItem(`${OFFLINE_FARMERS_KEY}_${tempId}`);
    showToast.success('Synced with cloud');
  } catch (error) {
    console.log('Background sync failed, will try later:', error);
  }
}

async function saveOffline(farmerData: Partial<FarmerProfile>): Promise<string> {
  const tempId = `temp_${Date.now()}`;
  const offlineFarmer = {
    ...farmerData,
    id: tempId,
    agentId: auth.currentUser?.uid,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    status: 'active',
    syncStatus: 'pending',
  };

  await AsyncStorage.setItem(
    `${OFFLINE_FARMERS_KEY}_${tempId}`,
    JSON.stringify(offlineFarmer)
  );

  return tempId;
}

async function getOfflineFarmersRaw(): Promise<{ key: string; data: FarmerProfile }[]> {
  try {
    const keys = await AsyncStorage.getAllKeys();
    const offlineKeys = keys.filter(k => k?.startsWith(`${OFFLINE_FARMERS_KEY}_`));
    const results: { key: string; data: FarmerProfile }[] = [];
    for (const key of offlineKeys) {
      try {
        const raw = await AsyncStorage.getItem(key);
        if (!raw) continue;
        const parsed = JSON.parse(raw) as FarmerProfile;
        results.push({ key, data: parsed });
      } catch (err) {
        console.warn('Failed to parse offline item', key, err);
      }
    }
    return results;
  } catch (err) {
    console.warn('Failed to read offline keys', err);
    return [];
  }
}

export const FarmerService = {
  async syncLocalToCloud(farmer: FarmerProfile): Promise<void> {
    try {
      const currentUser = auth.currentUser;
      if (!currentUser) {
        const msg = 'Not authenticated - cannot write to Firestore';
        await AsyncStorage.setItem('@last_sync_error', msg);
        throw new Error(msg);
      }

      if (farmer.agentId !== currentUser.uid) {
        const msg = 'Permission denied - you do not own this farmer record';
        await AsyncStorage.setItem('@last_sync_error', msg);
        throw new Error(msg);
      }

      const farmersRef = collection(firestore, COLLECTION);
      await addDoc(farmersRef, {
        ...farmer,
        agentId: currentUser.uid,
        syncedAt: new Date().toISOString(),
      });
    } catch (error: any) {
      const msg = error?.message ?? String(error);
      await AsyncStorage.setItem('@last_sync_error', msg);
      throw error;
    }
  },

  async getStats(): Promise<Stats> {
    try {
      const farmersRef = collection(firestore, 'farmers');
      const visitsRef = collection(firestore, 'visits');

      const [farmersSnapshot, visitsSnapshot] = await Promise.all([
        getDocs(farmersRef),
        getDocs(visitsRef),
      ]);

      const startOfMonth = new Date();
      startOfMonth.setDate(1);
      startOfMonth.setHours(0, 0, 0, 0);

      const stats: Stats = {
        activeFarmers: farmersSnapshot.docs.filter((d) => d.data().status === 'active').length,
        totalFarmers: farmersSnapshot.size,
        pendingVisits: visitsSnapshot.docs.filter((d) => d.data().status === 'pending').length,
        completedVisits: visitsSnapshot.docs.filter((d) => d.data().status === 'completed').length,
        thisMonthVisits: visitsSnapshot.docs.filter((d) => {
          const visitDate = new Date(d.data().date);
          return visitDate >= startOfMonth;
        }).length,
      };

      return stats;
    } catch (error) {
      showToast.error('Failed to fetch statistics');
      console.error('Stats fetch error:', error);
      throw error;
    }
  },

  async getAllFarmers(): Promise<FarmerProfile[]> {
    try {
      const farmersRef = collection(firestore, 'farmers');
      const snapshot = await getDocs(farmersRef);
      return snapshot.docs.map(d => ({
        id: d.id,
        ...(d.data() as any),
      } as FarmerProfile));
    } catch (error) {
      showToast.error('Failed to fetch farmers');
      throw error;
    }
  },

  async registerFarmer(farmerData: Partial<FarmerProfile>): Promise<string> {
    if (!farmerData.biodata?.name || !farmerData.biodata?.phone) {
      showToast.error('Name and phone are required');
      throw new Error('Missing required fields');
    }

    const tempId = await saveOffline(farmerData);
    showToast.success('Farmer saved successfully');
    attemptSync(farmerData, tempId).catch(console.error);
    return tempId;
  },

  async saveFarmerToFirebase(farmerData: any) {
    if (!firestore) throw new Error('Firestore not initialized');
    if (!farmerData || typeof farmerData !== 'object') throw new Error('Invalid farmer data');

    const currentUser = auth.currentUser;
    if (!currentUser) {
      const msg = 'Not authenticated - cannot save to cloud';
      await AsyncStorage.setItem('@last_sync_error', msg);
      throw new Error(msg);
    }

    const payload = {
      ...farmerData,
      agentId: currentUser.uid,
      updatedAt: new Date().toISOString(),
    };

    try {
      const id = farmerData.id ?? farmerData._id ?? null;
      if (id && !String(id).startsWith('temp_')) {
        const docRef = doc(firestore, COLLECTION, String(id));
        await setDoc(docRef, payload, { merge: true });
        return { id: String(id) };
      }

      const colRef = collection(firestore, COLLECTION);
      const newDoc = await addDoc(colRef, { ...payload, createdAt: new Date().toISOString() });
      return { id: newDoc.id };
    } catch (err: any) {
      const msg = err?.message ?? String(err);
      await AsyncStorage.setItem('@last_sync_error', msg);
      throw err;
    }
  },

  async getOfflineFarmers(): Promise<FarmerProfile[]> {
    const raws = await getOfflineFarmersRaw();
    return raws.map(r => r.data);
  },

  async syncOfflineFarmers(): Promise<void> {
    const raws = await getOfflineFarmersRaw();
    if (raws.length === 0) return;

    for (const { key, data } of raws) {
      try {
        await this.syncLocalToCloud(data);
        await AsyncStorage.removeItem(key);
      } catch (err: any) {
        const errMsg = err?.message ?? String(err);
        console.warn('syncLocalToCloud error for', key, errMsg);

        const isPermissionError =
          (err && err.code === 'permission-denied') ||
          /permission/i.test(errMsg) ||
          /Not authenticated/i.test(errMsg);

        if (isPermissionError) {
          try {
            const sent = await postToBackendIfConfigured(data);
            if (sent) showToast.success('Synced with backend');
            else showToast.error('Failed to sync with backend');
          } catch (backendErr) {
            console.error('Backend sync error:', backendErr);
            showToast.error('Failed to sync with backend');
          }
        } else {
          console.log('Will retry sync later for', key);
        }
      }
    }
  },
};