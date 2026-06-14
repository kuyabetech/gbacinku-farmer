import NetInfo from '@react-native-community/netinfo';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { FarmerService } from '../services/FarmerService'; // Updated import path
import { showToast } from './toast';

const SYNC_QUEUE_KEY = '@sync_queue';

export const syncManager = {
  async addToSyncQueue(data: any) {
    try {
      const queue = await this.getSyncQueue();
      queue.push({ data, timestamp: Date.now() });
      await AsyncStorage.setItem(SYNC_QUEUE_KEY, JSON.stringify(queue));
    } catch (error) {
      console.error('Error adding to sync queue:', error);
    }
  },

  async getSyncQueue(): Promise<any[]> {
    try {
      const queue = await AsyncStorage.getItem(SYNC_QUEUE_KEY);
      return queue ? JSON.parse(queue) : [];
    } catch (error) {
      console.error('Error getting sync queue:', error);
      return [];
    }
  },

  async processSyncQueue() {
    try {
      const isConnected = (await NetInfo.fetch()).isConnected;
      if (!isConnected) {
        showToast.warning('No internet connection');
        return;
      }

      const queue = await this.getSyncQueue();
      if (queue.length === 0) return;

      let syncedCount = 0;
      for (const item of queue) {
        try {
          await FarmerService.syncLocalToCloud(item.data);
          syncedCount++;
        } catch (error) {
          console.error('Sync error for item:', error);
        }
      }

      if (syncedCount === queue.length) {
        await AsyncStorage.setItem(SYNC_QUEUE_KEY, JSON.stringify([]));
        showToast.success(`Successfully synced ${syncedCount} items`);
      } else {
        showToast.warning(`Synced ${syncedCount}/${queue.length} items`);
      }
    } catch (error) {
      showToast.error('Sync process failed');
      console.error('Sync error:', error);
    }
  },

  startAutoSync(interval = 300000) { // 5 minutes
    setInterval(() => {
      this.processSyncQueue();
    }, interval);
  }
};
