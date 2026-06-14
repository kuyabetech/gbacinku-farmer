import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Card } from '../../components/common/Card';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { collection, query, where, onSnapshot, Timestamp } from 'firebase/firestore';
import { firestore } from '../../firebase/firebase';

export default function ReportsScreen({ navigation }) {
  const [dateRange, setDateRange] = useState({
    start: new Date(new Date().setDate(1)), // First day of current month
    end: new Date(),
  });
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [activeFilter, setActiveFilter] = useState('all');
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState({
    totalVisits: 0,
    completed: 0,
    pending: 0,
    cancelled: 0,
    thisWeek: 0,
    nextWeek: 0,
  });

  const statsData = [
    { title: 'Total Visits', value: stats.totalVisits, icon: 'calendar-check' },
    { title: 'Completed', value: stats.completed, icon: 'check-circle', color: '#4CAF50' },
    { title: 'Pending', value: stats.pending, icon: 'clock-outline', color: '#FFA000' },
    { title: 'Cancelled', value: stats.cancelled, icon: 'close-circle', color: '#F44336' },
  ];

  const renderDateRange = () => (
    <Card style={styles.dateRangeCard}>
      <TouchableOpacity 
        style={styles.dateButton}
        onPress={() => setShowDatePicker(true)}
      >
        <MaterialCommunityIcons name="calendar-range" size={24} color="#2E7D32" />
        <Text style={styles.dateText}>
          {dateRange.start.toLocaleDateString()} - {dateRange.end.toLocaleDateString()}
        </Text>
      </TouchableOpacity>
    </Card>
  );

  useEffect(() => {
    const visitsRef = collection(firestore, 'visits');
    const now = new Date();
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - now.getDay());
    const endOfNextWeek = new Date(startOfWeek);
    endOfNextWeek.setDate(startOfWeek.getDate() + 14);

    setLoading(true);

    const unsubscribe = onSnapshot(
      query(visitsRef, where('date', '>=', Timestamp.fromDate(startOfWeek))),
      (snapshot) => {
        const visits = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        
        setStats({
          totalVisits: visits.length,
          completed: visits.filter(v => v.status === 'completed').length,
          pending: visits.filter(v => v.status === 'pending').length,
          cancelled: visits.filter(v => v.status === 'cancelled').length,
          thisWeek: visits.filter(v => {
            const visitDate = v.date.toDate();
            return visitDate >= startOfWeek && visitDate < new Date(startOfWeek.getTime() + 7 * 24 * 60 * 60 * 1000);
          }).length,
          nextWeek: visits.filter(v => {
            const visitDate = v.date.toDate();
            return visitDate >= new Date(startOfWeek.getTime() + 7 * 24 * 60 * 60 * 1000) && visitDate < endOfNextWeek;
          }).length,
        });
        setLoading(false);
      },
      (error) => {
        console.error('Visits fetch error:', error);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [dateRange]);

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Visit Reports</Text>
        {renderDateRange()}
      </View>

      <View style={styles.statsGrid}>
        {statsData.map((stat, index) => (
          <Card key={index} style={styles.statCard}>
            <MaterialCommunityIcons 
              name={stat.icon} 
              size={24} 
              color={stat.color || '#2E7D32'} 
            />
            <Text style={[styles.statValue, { color: stat.color || '#2E7D32' }]}>
              {stat.value}
            </Text>
            <Text style={styles.statTitle}>{stat.title}</Text>
          </Card>
        ))}
      </View>

      <Card style={styles.upcomingCard}>
        <Text style={styles.sectionTitle}>Upcoming Visits</Text>
        <View style={styles.upcomingStats}>
          <View style={styles.upcomingItem}>
            <Text style={styles.upcomingValue}>{stats.thisWeek}</Text>
            <Text style={styles.upcomingLabel}>This Week</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.upcomingItem}>
            <Text style={styles.upcomingValue}>{stats.nextWeek}</Text>
            <Text style={styles.upcomingLabel}>Next Week</Text>
          </View>
        </View>
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  header: { padding: 16 },
  title: { fontSize: 24, fontWeight: '700', color: '#1B5E20', marginBottom: 16 },
  dateRangeCard: { padding: 12 },
  dateButton: { flexDirection: 'row', alignItems: 'center' },
  dateText: { marginLeft: 8, fontSize: 16, color: '#2E7D32' },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 8,
  },
  statCard: {
    width: '48%',
    margin: '1%',
    padding: 16,
    alignItems: 'center',
  },
  statValue: { fontSize: 24, fontWeight: '700', marginVertical: 8 },
  statTitle: { fontSize: 14, color: '#666' },
  upcomingCard: { margin: 16, padding: 16 },
  sectionTitle: { fontSize: 18, fontWeight: '600', color: '#1B5E20', marginBottom: 16 },
  upcomingStats: { flexDirection: 'row', justifyContent: 'space-around' },
  upcomingItem: { alignItems: 'center' },
  upcomingValue: { fontSize: 32, fontWeight: '700', color: '#2E7D32' },
  upcomingLabel: { fontSize: 14, color: '#666', marginTop: 4 },
  divider: { width: 1, backgroundColor: '#E0E0E0' },
});
