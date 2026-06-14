import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import { addDoc, collection } from 'firebase/firestore';
import { firestore } from '../firebase/firebase'; // adjust path to your Firestore instance

const OFFLINE_USER_KEY = 'offline_user';
const OFFLINE_CREDENTIALS_KEY = 'offline_credentials';

export interface OfflineUser {
  uid: string;
  email: string;
  displayName?: string;
  role?: string;
}

export const offlineStorage = {
  saveUserOffline: async (user: OfflineUser) => {
    try {
      await AsyncStorage.setItem(OFFLINE_USER_KEY, JSON.stringify(user));
    } catch (error) {
      console.error('Error saving user offline:', error);
    }
  },

  saveCredentials: async (email: string, password: string) => {
    try {
      await AsyncStorage.setItem(
        OFFLINE_CREDENTIALS_KEY,
        JSON.stringify({ email, password })
      );
    } catch (error) {
      console.error('Error saving credentials:', error);
    }
  },

  getOfflineUser: async (): Promise<OfflineUser | null> => {
    try {
      const user = await AsyncStorage.getItem(OFFLINE_USER_KEY);
      return user ? JSON.parse(user) : null;
    } catch (error) {
      console.error('Error retrieving offline user:', error);
      return null;
    }
  },

  getCredentials: async (): Promise<{ email: string; password: string } | null> => {
    try {
      const creds = await AsyncStorage.getItem(OFFLINE_CREDENTIALS_KEY);
      return creds ? JSON.parse(creds) : null;
    } catch (error) {
      console.error('Error retrieving credentials:', error);
      return null;
    }
  },

  clearOfflineData: async () => {
    try {
      await AsyncStorage.multiRemove([OFFLINE_USER_KEY, OFFLINE_CREDENTIALS_KEY]);
    } catch (error) {
      console.error('Error clearing offline data:', error);
    }
  },
};

export const STORAGE_KEYS = {
  PENDING_FARMERS: '@pending_farmers',
  LAST_SYNC: '@last_sync',
};

export const saveFarmerLocally = async (farmerData: Record<string, any>) => {
  try {
    const pendingFarmers = await AsyncStorage.getItem(STORAGE_KEYS.PENDING_FARMERS);
    const farmers = pendingFarmers ? JSON.parse(pendingFarmers) : [];
    farmers.push({ ...farmerData, localId: Date.now().toString() });
    await AsyncStorage.setItem(STORAGE_KEYS.PENDING_FARMERS, JSON.stringify(farmers));
    return true;
  } catch (error) {
    console.error('Error saving farmer locally:', error);
    return false;
  }
};

export const syncFarmersToServer = async () => {
  try {
    const isConnected = (await NetInfo.fetch()).isConnected;
    if (!isConnected) return false;

    const pendingFarmers = await AsyncStorage.getItem(STORAGE_KEYS.PENDING_FARMERS);
    if (!pendingFarmers) return true;

    const farmers = JSON.parse(pendingFarmers);

    const farmersCollection = collection(firestore, 'farmers');

    for (const farmer of farmers) {
      await addDoc(farmersCollection, {
        ...farmer,
        syncedAt: new Date().toISOString(),
      });
    }

    await AsyncStorage.setItem(STORAGE_KEYS.PENDING_FARMERS, JSON.stringify([]));
    await AsyncStorage.setItem(STORAGE_KEYS.LAST_SYNC, new Date().toISOString());

    return true;
  } catch (error) {
    console.error('Sync error:', error);
    return false;
  }
};
