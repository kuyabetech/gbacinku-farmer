import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useAuth } from '../../hooks/useAuth';

export default function FarmerDashboard() {
  const { user } = useAuth();

  const stats = {
    activeListings: 5,
    pendingOrders: 2,
    totalSales: '₦15,000',
  };

  const QuickAction = ({ title, onPress }: { title: string; onPress: () => void }) => (
    <TouchableOpacity style={styles.actionButton} onPress={onPress}>
      <Text style={styles.actionText}>{title}</Text>
    </TouchableOpacity>
  );

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.welcome}>Welcome back, {user?.displayName || 'Farmer'}</Text>
      </View>

      <View style={styles.statsGrid}>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{stats.activeListings}</Text>
          <Text style={styles.statLabel}>Active Listings</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{stats.pendingOrders}</Text>
          <Text style={styles.statLabel}>Pending Orders</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{stats.totalSales}</Text>
          <Text style={styles.statLabel}>Total Sales</Text>
        </View>
      </View>

      <Text style={styles.sectionTitle}>Quick Actions</Text>
      <View style={styles.actionsGrid}>
        <QuickAction title="Add Produce" onPress={() => {}} />
        <QuickAction title="View Orders" onPress={() => {}} />
        <QuickAction title="Market Prices" onPress={() => {}} />
        <QuickAction title="My Profile" onPress={() => {}} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  header: { padding: 16, backgroundColor: '#2E7D32' },
  welcome: { fontSize: 20, color: '#FFFFFF', fontWeight: '600' },
  statsGrid: { flexDirection: 'row', padding: 16, justifyContent: 'space-between' },
  statCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    padding: 12,
    margin: 4,
    borderRadius: 8,
    elevation: 2,
    alignItems: 'center',
  },
  statNumber: { fontSize: 24, fontWeight: '700', color: '#2E7D32' },
  statLabel: { fontSize: 12, color: '#666666', marginTop: 4 },
  sectionTitle: { fontSize: 18, fontWeight: '600', padding: 16, color: '#1B5E20' },
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 8,
    justifyContent: 'space-between',
  },
  actionButton: {
    width: '48%',
    backgroundColor: '#FFFFFF',
    padding: 16,
    margin: 4,
    borderRadius: 8,
    elevation: 2,
    alignItems: 'center',
  },
  actionText: { color: '#2E7D32', fontWeight: '600' },
});
