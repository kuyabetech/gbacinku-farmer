import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../../hooks/useAuth';
import { firestore } from '../../firebase/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { FarmerService } from '../../services/FarmerService';
import { showToast } from '../../utils/toast';
import { ENV } from '../../config/env';
import NetInfo from '@react-native-community/netinfo';

export default function ProfileScreen() {
  const { user, logout } = useAuth();
  const uid = user?.id ?? user?.uid ?? null;

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [displayName, setDisplayName] = useState(user?.displayName ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [town, setTown] = useState('');
  const [role, setRole] = useState(user?.role ?? 'agent');
  const [pendingCount, setPendingCount] = useState(0);
  const [lastSync, setLastSync] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [lastSyncAttempt, setLastSyncAttempt] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState(true);

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener(state => {
      setIsOnline(!!state.isConnected);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    // load agent doc from Firestore (agents collection)
    let mounted = true;
    const loadProfile = async () => {
      if (!uid) return;
      setLoading(true);
      try {
        const ref = doc(firestore, 'agents', uid);
        const snap = await getDoc(ref);
        if (snap.exists() && mounted) {
          const data = snap.data() as any;
          if (data.displayName) setDisplayName(data.displayName);
          if (data.phone) setPhone(data.phone);
          if (data.town) setTown(data.town);
          if (data.role) setRole(data.role);
        }
      } catch (err) {
        console.warn('Failed to load agent profile', err);
      } finally {
        if (mounted) setLoading(false);
      }
    };

    const loadOfflineInfo = async () => {
      try {
        // count offline items saved with FarmerService keys like @offline_farmers_<tempId>
        const keys = await AsyncStorage.getAllKeys();
        const offlineKeys = keys.filter(k => k?.startsWith('@offline_farmers_'));
        setPendingCount(offlineKeys.length);

        const ls = await AsyncStorage.getItem('@last_sync');
        setLastSync(ls);
      } catch (err) {
        console.warn('Failed to load offline info', err);
      }
    };

    const loadSyncStatus = async () => {
      try {
        const lastError = await AsyncStorage.getItem('@last_sync_error');
        const lastAttempt = await AsyncStorage.getItem('@last_sync_attempt');
        setSyncError(lastError);
        setLastSyncAttempt(lastAttempt);
      } catch (err) {
        console.warn('Failed to load sync status', err);
      }
    };

    loadProfile();
    loadOfflineInfo();
    loadSyncStatus();

    return () => {
      mounted = false;
    };
  }, [uid]);

  const handleSaveProfile = async () => {
    if (!uid) {
      showToast.error('Not authenticated');
      return;
    }
    setSaving(true);
    try {
      // save to agents collection
      const ref = doc(firestore, 'agents', uid);
      await setDoc(
        ref,
        {
          displayName,
          phone,
          town,
          role,
          updatedAt: new Date().toISOString(),
        },
        { merge: true }
      );
      showToast.success('Profile saved');
    } catch (err: any) {
      console.error('Save profile error', err);
      showToast.error('Failed to save profile');
    } finally {
      setSaving(false);
    }
  };

  const processBatchSync = async (offlineKeys: string[]) => {
    let successCount = 0;
    let failedItems: string[] = [];

    for (const key of offlineKeys) {
      try {
        const data = await AsyncStorage.getItem(key);
        if (!data) continue;

        const farmerData = JSON.parse(data);
        await FarmerService.saveFarmerToFirebase(farmerData);
        await AsyncStorage.removeItem(key);
        successCount++;
      } catch (err) {
        console.error(`Failed to sync item ${key}:`, err);
        failedItems.push(key);
      }
    }

    return { successCount, failedItems };
  };

  const handleSyncNow = async () => {
    if (!isOnline) {
      showToast.error('No internet connection');
      return;
    }

    setLoading(true);
    setSyncError(null);
    const attemptTime = new Date().toISOString();
    
    try {
      if (!ENV.BACKEND_URL) {
        throw new Error('Backend URL not configured');
      }

      await AsyncStorage.setItem('@last_sync_attempt', attemptTime);
      setLastSyncAttempt(attemptTime);

      // Get all offline entries
      const keys = await AsyncStorage.getAllKeys();
      const offlineKeys = keys.filter(k => k?.startsWith('@offline_farmers_'));

      if (offlineKeys.length === 0) {
        showToast.success('No offline data to sync');
        return;
      }

      // Process in batches
      const { successCount, failedItems } = await processBatchSync(offlineKeys);

      // Update sync status
      const now = new Date().toISOString();
      await AsyncStorage.setItem('@last_sync', now);
      setLastSync(now);
      
      // Update pending count
      const remainingKeys = await AsyncStorage.getAllKeys();
      const remainingOfflineKeys = remainingKeys.filter(k => k?.startsWith('@offline_farmers_'));
      setPendingCount(remainingOfflineKeys.length);

      if (failedItems.length > 0) {
        const errorMessage = `Sync partial: ${successCount} saved, ${failedItems.length} failed`;
        setSyncError(errorMessage);
        showToast.warning(errorMessage);
      } else {
        setSyncError(null);
        showToast.success(`Successfully synced ${successCount} items`);
      }
    } catch (err: any) {
      const errorMessage = err?.message || 'Sync failed. Please try again later.';
      console.error('SyncNow error:', errorMessage);
      await AsyncStorage.setItem('@last_sync_error', errorMessage);
      setSyncError(errorMessage);
      showToast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const confirmLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout',
        style: 'destructive',
        onPress: async () => {
          try {
            await logout();
          } catch (err) {
            console.warn('Logout failed', err);
            showToast.error('Logout failed');
          }
        },
      },
    ]);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 32 }}>
      <View style={styles.header}>
        <View style={styles.avatarPlaceholder}>
          <MaterialCommunityIcons name="account" size={48} color="white" />
        </View>
        <Text style={styles.userName}>{displayName || 'Agent'}</Text>
        <Text style={styles.userRole}>{(role || 'agent').toUpperCase()}</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Profile</Text>

        <Text style={styles.label}>Full name</Text>
        <TextInput
          style={styles.input}
          value={displayName}
          onChangeText={setDisplayName}
          placeholder="Full name"
        />

        <Text style={styles.label}>Phone</Text>
        <TextInput
          style={styles.input}
          value={phone}
          onChangeText={setPhone}
          placeholder="Phone number"
          keyboardType="phone-pad"
        />

        <Text style={styles.label}>Town</Text>
        <TextInput
          style={styles.input}
          value={town}
          onChangeText={setTown}
          placeholder="Town / Village"
        />

        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 12 }}>
          <TouchableOpacity
            style={[styles.button, { flex: 1, marginRight: 8 }]}
            onPress={handleSaveProfile}
            disabled={saving}
          >
            {saving ? <ActivityIndicator color="white" /> : <Text style={styles.buttonText}>Save Profile</Text>}
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.buttonSecondary,
              { width: 120 },
              !isOnline && styles.buttonDisabled
            ]}
            onPress={handleSyncNow}
            disabled={loading || !isOnline}
          >
            {loading ? (
              <ActivityIndicator color="#2E7D32" />
            ) : (
              <>
                <Text style={styles.buttonSecondaryText}>
                  {isOnline ? 'Sync Now' : 'Offline'}
                </Text>
                {!isOnline && (
                  <Text style={styles.offlineText}>No connection</Text>
                )}
              </>
            )}
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Sync Status</Text>
        <Text style={styles.detail}>Pending offline submissions: {pendingCount}</Text>
        <Text style={styles.detail}>Last sync: {lastSync ? new Date(lastSync).toLocaleString() : 'Never'}</Text>
        {syncError && (
          <Text style={[styles.detail, { color: '#D32F2F' }]}>
            Last error: {syncError}
          </Text>
        )}
        {lastSyncAttempt && (
          <Text style={styles.detail}>
            Last attempt: {new Date(lastSyncAttempt).toLocaleString()}
          </Text>
        )}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Account</Text>

        <TouchableOpacity style={styles.settingItem} onPress={() => {/* navigate to change password if implemented */}}>
          <MaterialCommunityIcons name="lock" size={20} color="#2E7D32" />
          <View style={{ marginLeft: 12, flex: 1 }}>
            <Text style={styles.settingTitle}>Change Password</Text>
            <Text style={styles.settingSubtitle}>Update your account password</Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity style={styles.logoutButton} onPress={confirmLogout}>
          <MaterialCommunityIcons name="logout" size={20} color="#D32F2F" />
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  header: {
    backgroundColor: '#2E7D32',
    padding: 24,
    alignItems: 'center',
  },
  avatarPlaceholder: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: 'rgba(255,255,255,0.18)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  userName: { fontSize: 20, color: 'white', fontWeight: '700' },
  userRole: { fontSize: 12, color: 'rgba(255,255,255,0.9)', marginTop: 4 },

  section: {
    marginTop: 16,
    backgroundColor: 'white',
    borderRadius: 8,
    marginHorizontal: 16,
    padding: 16,
    elevation: 2,
  },
  sectionTitle: { fontSize: 18, fontWeight: '600', color: '#1B5E20', marginBottom: 12 },

  label: { fontSize: 14, color: '#333', marginBottom: 6 },
  input: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
  },

  button: { backgroundColor: '#2E7D32', padding: 12, borderRadius: 8, alignItems: 'center' },
  buttonText: { color: 'white', fontWeight: '600' },

  buttonSecondary: { backgroundColor: '#E8F5E9', padding: 12, borderRadius: 8, alignItems: 'center' },
  buttonSecondaryText: { color: '#2E7D32', fontWeight: '600' },

  detail: { fontSize: 14, color: '#444', marginBottom: 6 },

  settingItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  settingTitle: { fontSize: 16, color: '#333' },
  settingSubtitle: { fontSize: 13, color: '#666' },

  logoutButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 12, padding: 12, borderRadius: 8, backgroundColor: 'white', elevation: 2 },
  logoutText: { marginLeft: 8, fontSize: 16, color: '#D32F2F', fontWeight: '600' },

  buttonDisabled: {
    backgroundColor: '#f5f5f5',
    opacity: 0.7,
  },
  offlineText: {
    fontSize: 10,
    color: '#666',
    marginTop: 2,
  },
});