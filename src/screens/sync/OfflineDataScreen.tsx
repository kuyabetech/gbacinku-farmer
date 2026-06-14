import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { showToast } from '../../utils/toast';

interface OfflineFarmer {
  id: string;
  name: string;
  phone?: string;
  createdAt: string;
  tempId: string;
}

export default function OfflineDataScreen({ navigation }: any) {
  const [loading, setLoading] = useState(true);
  const [offlineFarmers, setOfflineFarmers] = useState<OfflineFarmer[]>([]);

  const loadOfflineData = async () => {
    setLoading(true);
    try {
      const keys = await AsyncStorage.getAllKeys();
      const offlineKeys = keys.filter(k => k?.startsWith('@offline_farmers_'));
      
      const farmers: OfflineFarmer[] = [];
      for (const key of offlineKeys) {
        const data = await AsyncStorage.getItem(key);
        if (data) {
          const farmer = JSON.parse(data);
          farmers.push({
            ...farmer,
            tempId: key.replace('@offline_farmers_', ''),
          });
        }
      }
      
      setOfflineFarmers(farmers.sort((a, b) => 
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      ));
    } catch (err) {
      console.error('Load offline data error:', err);
      showToast.error('Failed to load offline data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOfflineData();
  }, []);

  const renderItem = ({ item }: { item: OfflineFarmer }) => (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Text style={styles.farmerName}>{item.name}</Text>
        <Text style={styles.timestamp}>
          {new Date(item.createdAt).toLocaleDateString()}
        </Text>
      </View>
      {item.phone && (
        <Text style={styles.phone}>📱 {item.phone}</Text>
      )}
      <Text style={styles.tempId}>ID: {item.tempId}</Text>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Offline Data</Text>
        <TouchableOpacity 
          style={styles.refreshButton}
          onPress={loadOfflineData}
        >
          <MaterialCommunityIcons name="refresh" size={24} color="#2E7D32" />
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#2E7D32" style={styles.loader} />
      ) : (
        <>
          <Text style={styles.count}>
            {offlineFarmers.length} farmers pending sync
          </Text>
          <FlatList
            data={offlineFarmers}
            renderItem={renderItem}
            keyExtractor={item => item.tempId}
            contentContainerStyle={styles.list}
            ListEmptyComponent={
              <Text style={styles.emptyText}>No offline data to sync</Text>
            }
          />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: 'white',
    elevation: 2,
  },
  title: {
    fontSize: 20,
    fontWeight: '600',
    color: '#1B5E20',
  },
  refreshButton: {
    padding: 8,
  },
  count: {
    fontSize: 14,
    color: '#666',
    padding: 16,
    paddingBottom: 8,
  },
  list: {
    padding: 16,
  },
  card: {
    backgroundColor: 'white',
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
    elevation: 1,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  farmerName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  timestamp: {
    fontSize: 12,
    color: '#666',
  },
  phone: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  tempId: {
    fontSize: 12,
    color: '#888',
  },
  loader: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    textAlign: 'center',
    color: '#666',
    marginTop: 32,
  },
});
