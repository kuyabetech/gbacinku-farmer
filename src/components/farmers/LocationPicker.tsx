import React, { useState, useEffect } from 'react';
import { View, StyleSheet, TouchableOpacity, Text } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import * as Location from 'expo-location';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Coordinates } from '../../types/FarmerTypes';

interface LocationPickerProps {
  coordinates?: Coordinates;
  onLocationSelect: (coords: Coordinates) => void;
}

export default function LocationPicker({ coordinates, onLocationSelect }: LocationPickerProps) {
  const [location, setLocation] = useState(coordinates);

  const getCurrentLocation = async () => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') return;

    const position = await Location.getCurrentPositionAsync({});
    const newCoords = {
      latitude: position.coords.latitude,
      longitude: position.coords.longitude,
      accuracy: position.coords.accuracy,
    };
    setLocation(newCoords);
    onLocationSelect(newCoords);
  };

  return (
    <View style={styles.container}>
      <MapView
        style={styles.map}
        initialRegion={{
          latitude: location?.latitude ?? 6.5244,
          longitude: location?.longitude ?? 3.3792,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        }}
      >
        {location && <Marker coordinate={location} />}
      </MapView>
      
      <TouchableOpacity 
        style={styles.button}
        onPress={getCurrentLocation}
      >
        <MaterialCommunityIcons name="crosshairs-gps" size={24} color="white" />
        <Text style={styles.buttonText}>Get Current Location</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { height: 300, margin: 16 },
  map: { flex: 1, borderRadius: 8 },
  button: {
    position: 'absolute',
    bottom: 16,
    right: 16,
    backgroundColor: '#2E7D32',
    padding: 12,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
  },
  buttonText: { color: 'white', marginLeft: 8 },
});
