import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, RefreshControl } from 'react-native';
import { useAuth } from '../../hooks/useAuth';
import { Card } from '../../components/common/Card';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useDashboardStats } from '../../hooks/useDashboardStats';
import { syncManager } from '../../utils/syncManager';
import { useNavigation } from '@react-navigation/native';
import { showToast } from '../../utils/toast';

export default function AgentDashboard() {
  const navigation = useNavigation();
  const { user } = useAuth();
  const { stats, loading, refreshStats } = useDashboardStats();
  const [isRefreshing, setIsRefreshing] = useState(false);

  const quickActions = [
    {
      title: 'Add Farmer',
      icon: 'account-plus',
      onPress: () => navigation.navigate('Farmers', {
        screen: 'AddFarmer'
      })
    },
    {
      title: 'Schedule Visit',
      icon: 'calendar-plus',
      onPress: () => navigation.navigate('Reports', {
        screen: 'ScheduleVisit'
      })
    },
    {
      title: 'View Reports',
      icon: 'chart-box',
      onPress: () => navigation.navigate('Reports')
    },
    {
      title: 'Sync Data',
      icon: 'cloud-sync',
      onPress: async () => {
        try {
          await syncManager.processSyncQueue();
          await refreshStats();
          showToast.success('Sync completed');
        } catch (error) {
          showToast.error('Sync failed');
        }
      }
    }
  ];

  const onRefresh = useCallback(async () => {
    try {
      setIsRefreshing(true);
      await refreshStats();
    } catch (error) {
      showToast.error('Failed to refresh dashboard');
    } finally {
      setIsRefreshing(false);
    }
  }, [refreshStats]);

  return (
    <ScrollView 
      style={styles.container}
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={onRefresh}
          colors={['#2E7D32']}
        />
      }
    >
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <Text style={styles.appName}>GBACINKU</Text>
          <Text style={styles.greeting}>Welcome back,</Text>
          <Text style={styles.userName}>{user?.displayName || 'Agent'}</Text>
        </View>
      </View>

      <View style={styles.content}>
        <View style={styles.metricsGrid}>
          {loading ? (
            <ActivityIndicator size="large" color="#2E7D32" />
          ) : (
            [
              { title: 'Total Farmers', value: stats.totalFarmers, icon: 'account-multiple' },
              { title: 'Active Farmers', value: stats.activeFarmers, icon: 'account-check' },
              { title: 'Pending Visits', value: stats.pendingVisits, icon: 'calendar-clock' },
              { title: 'This Month', value: stats.thisMonthVisits, icon: 'calendar-month' },
              { title: 'Completed', value: stats.completedVisits, icon: 'check-circle' },
              { title: 'Unsynced', value: stats.unsynced, icon: 'cloud-alert' }
            ].map((metric, index) => (
              <Card key={index} style={styles.metricCard}>
                <MaterialCommunityIcons name={metric.icon} size={24} color="#2E7D32" />
                <Text style={styles.metricValue}>{metric.value}</Text>
                <Text style={styles.metricTitle}>{metric.title}</Text>
              </Card>
            ))
          )}
        </View>

        <Text style={styles.sectionTitle}>Quick Actions</Text>
        <View style={styles.actionsGrid}>
          {quickActions.map((action, index) => (
            <Card key={index} style={styles.actionCard}>
              <TouchableOpacity 
                style={styles.actionButton}
                onPress={action.onPress}
              >
                <MaterialCommunityIcons name={action.icon} size={28} color="#2E7D32" />
                <Text style={styles.actionTitle}>{action.title}</Text>
              </TouchableOpacity>
            </Card>
          )) }
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    backgroundColor: '#2E7D32',
    paddingTop: 60,
    paddingBottom: 30,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  headerContent: {
    paddingHorizontal: 20,
  },
  appName: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 16,
    textAlign: 'center',
  },
  greeting: {
    fontSize: 16,
    color: 'rgba(255,255,255,0.8)',
  },
  userName: {
    fontSize: 24,
    fontWeight: '700',
    color: '#FFFFFF',
    marginTop: 4,
  },
  content: {
    marginTop: -20,
    paddingHorizontal: 16,
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  metricCard: {
    width: '31%',
    margin: '1%',
    alignItems: 'center',
    padding: 12,
  },
  metricValue: {
    fontSize: 24,
    fontWeight: '700',
    color: '#2E7D32',
    marginVertical: 8,
  },
  metricTitle: {
    fontSize: 12,
    color: '#666666',
    textAlign: 'center',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1B5E20',
    marginBottom: 16,
    marginLeft: 4,
  },
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -4,
  },
  actionCard: {
    width: '48%',
    margin: '1%',
    padding: 12,
  },
  actionButton: {
    alignItems: 'center',
  },
  actionTitle: {
    marginTop: 8,
    color: '#333333',
    fontSize: 14,
    fontWeight: '500',
  },
});
