import React from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';

export const AnalyticsScreen = () => {
  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Analytics Overview</Text>
      
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Regional Distribution</Text>
        <View style={styles.chart}>
          {/* Placeholder for chart component */}
          <Text>Chart will be implemented here</Text>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Crop Statistics</Text>
        <View style={styles.statsList}>
          <Text style={styles.statItem}>Maize: 45%</Text>
          <Text style={styles.statItem}>Rice: 30%</Text>
          <Text style={styles.statItem}>Cassava: 25%</Text>
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
  },
  section: {
    marginVertical: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
  },
  chart: {
    height: 200,
    backgroundColor: '#f5f5f5',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
  },
  statsList: {
    backgroundColor: '#f5f5f5',
    padding: 16,
    borderRadius: 8,
  },
  statItem: {
    fontSize: 16,
    marginVertical: 4,
  },
});
