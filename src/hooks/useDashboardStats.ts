import { useState, useEffect } from 'react';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { firestore, auth } from '../firebase/firebase';
import { showToast } from '../utils/toast';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const useDashboardStats = () => {
  const [stats, setStats] = useState({
    totalFarmers: 0,
    activeFarmers: 0,
    pendingVisits: 0,
    completedVisits: 0,
    thisMonthVisits: 0,
    unsynced: 0,
  });
  const [loading, setLoading] = useState(true);

  const fetchStats = async () => {
    if (!auth.currentUser) {
      showToast.error('Please login again');
      return;
    }

    try {
      setLoading(true);
      const userId = auth.currentUser.uid;

      const farmersRef = collection(firestore, 'farmers');
      const visitsRef = collection(firestore, 'visits');

      // Add user scope to queries
      const baseFarmerQuery = query(farmersRef, where('agentId', '==', userId));
      const baseVisitQuery = query(visitsRef, where('agentId', '==', userId));

      const [farmersSnap, pendingSnap, completedSnap] = await Promise.all([
        getDocs(baseFarmerQuery),
        getDocs(query(baseVisitQuery, where('status', '==', 'pending'))),
        getDocs(query(baseVisitQuery, where('status', '==', 'completed'))),
      ]).catch(error => {
        if (error.code === 'permission-denied') {
          showToast.error('Access denied - contact administrator');
        }
        throw error;
      });

      // Get unsynced count from AsyncStorage
      const syncQueue = await AsyncStorage.getItem('@sync_queue');
      const unsyncedCount = syncQueue ? JSON.parse(syncQueue).length : 0;

      // Calculate start of current month
      const now = new Date();
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

      setStats({
        totalFarmers: farmersSnap.size,
        activeFarmers: farmersSnap.docs.filter(doc => doc.data().status === 'Active').length,
        pendingVisits: pendingSnap.size,
        completedVisits: completedSnap.size,
        thisMonthVisits: completedSnap.docs.filter(doc => {
          const visitDate = doc.data().completedDate ? new Date(doc.data().completedDate) : null;
          return visitDate && visitDate >= startOfMonth;
        }).length,
        unsynced: unsyncedCount,
      });
    } catch (error: any) {
      console.error('Stats fetch error:', error);
      setStats({
        totalFarmers: 0,
        activeFarmers: 0,
        pendingVisits: 0,
        completedVisits: 0,
        thisMonthVisits: 0,
        unsynced: 0,
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  return { stats, loading, refreshStats: fetchStats };
};
