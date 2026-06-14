import React, { useState, useEffect } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { firestore } from '../../firebase/firebase';
import { View, Text, StyleSheet, FlatList, TextInput, TouchableOpacity, Platform } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import MapView, { Marker } from 'react-native-maps';

export default function FarmersList({ navigation }) {
  const [farmers, setFarmers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [isMapView, setIsMapView] = useState(false);

  useEffect(() => {
    const farmersRef = collection(firestore, 'farmers');
    const q = query(farmersRef, where('status', '!=', 'deleted'));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const farmersData = snapshot.docs.map(doc => {
        const data = doc.data();
        // normalize coordinates to { latitude, longitude } or null
        const rawCoords = data?.farm?.coordinates || null;
        let coordinates = null;
        if (rawCoords) {
          // Firestore GeoPoint typically has .latitude and .longitude
          if (typeof rawCoords.latitude === 'number' && typeof rawCoords.longitude === 'number') {
            coordinates = { latitude: rawCoords.latitude, longitude: rawCoords.longitude };
          } else if (typeof rawCoords._lat === 'number' && typeof rawCoords._long === 'number') {
            // some serialized shapes
            coordinates = { latitude: rawCoords._lat, longitude: rawCoords._long };
          } else if (Array.isArray(rawCoords) && rawCoords.length >= 2) {
            // [lat, lng]
            coordinates = { latitude: Number(rawCoords[0]), longitude: Number(rawCoords[1]) };
          } else if (rawCoords.lat && rawCoords.lng) {
            coordinates = { latitude: Number(rawCoords.lat), longitude: Number(rawCoords.lng) };
          } else {
            // last attempt: try numeric props
            const lat = rawCoords.latitude || rawCoords.lat || rawCoords._lat;
            const lng = rawCoords.longitude || rawCoords.lng || rawCoords._long;
            if (typeof lat === 'number' && typeof lng === 'number') {
              coordinates = { latitude: lat, longitude: lng };
            }
          }
        }

        return {
          id: doc.id,
          ...data,
          name: data?.biodata?.name,
          location: data?.biodata?.town,
          coordinates,
          status: data?.status || 'Active',
          syncStatus: data?.syncStatus || 'synced'
        };
      });
      setFarmers(farmersData);
      setLoading(false);
    }, (error) => {
      console.error('Farmers fetch error:', error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const filteredFarmers = farmers.filter(farmer => 
    (farmer.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
    (farmer.location || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  const farmersWithCoords = filteredFarmers.filter(f => f.coordinates && typeof f.coordinates.latitude === 'number' && typeof f.coordinates.longitude === 'number');

  const renderFarmerItem = ({ item }) => (
    <TouchableOpacity 
      style={[
        styles.farmerCard,
        item.syncStatus === 'pending' && styles.pendingSync
      ]}
      onPress={() => navigation.navigate('FarmerDetails', { farmerId: item.id })}
    >
      <View style={styles.farmerInfo}>
        <Text style={styles.farmerName}>{item.name}</Text>
        <Text style={styles.farmerLocation}>{item.location}</Text>
      </View>
      <View style={[styles.statusBadge, item.status === 'Active' ? styles.activeStatus : styles.pendingStatus]}>
        <Text style={styles.statusText}>{item.status}</Text>
      </View>
    </TouchableOpacity>
  );

  // compute initial region: use first farmer with coords or fallback
  const getInitialRegion = () => {
    if (farmersWithCoords.length > 0) {
      const { latitude, longitude } = farmersWithCoords[0].coordinates;
      return {
        latitude,
        longitude,
        latitudeDelta: 0.0922,
        longitudeDelta: 0.0421,
      };
    }
    return {
      latitude: 6.5244,
      longitude: 3.3792,
      latitudeDelta: 0.0922,
      longitudeDelta: 0.0421,
    };
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.searchBar}>
          <MaterialCommunityIcons name="magnify" size={24} color="#666" />
          <TextInput
            style={styles.searchInput}
            placeholder="Search farmers..."
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>
        <TouchableOpacity 
          style={styles.viewToggle}
          onPress={() => setIsMapView(!isMapView)}
        >
          <MaterialCommunityIcons 
            name={isMapView ? "format-list-bulleted" : "map"} 
            size={24} 
            color="#2E7D32" 
          />
        </TouchableOpacity>
      </View>

      {isMapView ? (
        <MapView
          style={styles.map}
          initialRegion={getInitialRegion()}
        >
          {farmersWithCoords.map(farmer => (
            <Marker
              key={farmer.id}
              coordinate={{
                latitude: farmer.coordinates.latitude,
                longitude: farmer.coordinates.longitude
              }}
              title={farmer.name}
              description={farmer.location}
              pinColor={farmer.syncStatus === 'pending' ? '#FFA000' : '#2E7D32'}
            />
          ))}
        </MapView>
      ) : (
        <FlatList
          data={filteredFarmers}
          renderItem={renderFarmerItem}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.listContainer}
          refreshing={loading}
          onRefresh={() => setLoading(true)}
        />
      )}

      <TouchableOpacity 
        style={styles.fab}
        onPress={() => navigation.navigate('AddFarmer')}
      >
        <MaterialCommunityIcons name="plus" size={24} color="white" />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: 'white',
    margin: 16,
    borderRadius: 8,
    elevation: 2,
  },
  searchInput: { flex: 1, marginLeft: 8, fontSize: 16 },
  listContainer: { padding: 16 },
  farmerCard: {
    flexDirection: 'row',
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 8,
    marginBottom: 8,
    elevation: 2,
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  farmerInfo: { flex: 1 },
  farmerName: { fontSize: 16, fontWeight: '600', color: '#2E7D32' },
  farmerLocation: { fontSize: 14, color: '#666', marginTop: 4 },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  activeStatus: { backgroundColor: '#E8F5E9' },
  pendingStatus: { backgroundColor: '#FFF3E0' },
  statusText: { fontSize: 12, fontWeight: '600' },
  fab: {
    position: 'absolute',
    right: 16,
    bottom: 16,
    backgroundColor: '#2E7D32',
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 4,
  },
  map: {
    flex: 1,
    width: '100%',
  },
  pendingSync: {
    borderLeftWidth: 4,
    borderLeftColor: '#FFA000',
  },
});
