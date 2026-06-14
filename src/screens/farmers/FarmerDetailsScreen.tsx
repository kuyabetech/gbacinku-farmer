import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Image, ActivityIndicator, Alert, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { doc, getDoc, deleteDoc } from 'firebase/firestore';
import { db } from '../../firebaseConfig';
import { Card } from '../../components/common/Card';
import MapView, { Marker } from 'react-native-maps';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { FarmerProfile } from '../../types/FarmerTypes';

type Props = NativeStackScreenProps<any, 'FarmerDetails'>;

export default function FarmerDetailsScreen({ route, navigation }: Props) {
  const [farmer, setFarmer] = useState<FarmerProfile | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const farmerId = route.params?.farmerId;

  useEffect(() => {
    const fetchFarmer = async () => {
      if (!farmerId) {
        setError('Farmer ID not provided');
        setLoading(false);
        return;
      }

      try {
        const farmerDoc = await getDoc(doc(db, 'farmers', farmerId));
        if (farmerDoc.exists()) {
          setFarmer(farmerDoc.data() as FarmerProfile);
        } else {
          setError('Farmer not found');
        }
      } catch (err) {
        console.error('Error fetching farmer:', err);
        setError('Failed to load farmer data');
      } finally {
        setLoading(false);
      }
    };

    fetchFarmer();
  }, [farmerId]);

  const handleDelete = () => {
    Alert.alert(
      "Delete Farmer",
      "Are you sure you want to delete this farmer's record?",
      [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Delete", 
          style: "destructive",
          onPress: async () => {
            try {
              await deleteDoc(doc(db, 'farmers', farmerId));
              navigation.goBack();
            } catch (err) {
              console.error('Delete error:', err);
              Alert.alert('Error', 'Failed to delete farmer');
            }
          }
        }
      ]
    );
  };

  const handleUpdate = () => {
    navigation.navigate('UpdateFarmer', { farmer, farmerId });
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.centerContent]}>
        <ActivityIndicator size="large" color="#2E7D32" />
        <Text style={styles.loadingText}>Loading farmer details...</Text>
      </View>
    );
  }

  if (error || !farmer) {
    return (
      <View style={[styles.container, styles.centerContent]}>
        <MaterialCommunityIcons name="alert-circle" size={40} color="red" />
        <Text style={styles.errorText}>{error || 'Farmer data not found'}</Text>
      </View>
    );
  }

  const renderSection = (title: string, icon: string, content: React.ReactNode) => (
    <Card style={styles.section}>
      <View style={styles.sectionHeader}>
        <MaterialCommunityIcons name={icon} size={24} color="#2E7D32" />
        <Text style={styles.sectionTitle}>{title}</Text>
      </View>
      {content}
    </Card>
  );

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        {farmer?.photos?.farmer ? (
          <Image 
            source={{ uri: farmer.photos.farmer }}
            style={styles.farmerPhoto}
          />
        ) : (
          <View style={styles.photoPlaceholder}>
            <MaterialCommunityIcons name="account" size={40} color="#2E7D32" />
          </View>
        )}
        <Text style={styles.farmerName}>{farmer?.biodata?.name || 'Unknown'}</Text>
        <View style={styles.buttonContainer}>
          <TouchableOpacity style={[styles.button, styles.updateButton]} onPress={handleUpdate}>
            <MaterialCommunityIcons name="pencil" size={20} color="white" />
            <Text style={styles.buttonText}>Update</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.button, styles.deleteButton]} onPress={handleDelete}>
            <MaterialCommunityIcons name="delete" size={20} color="white" />
            <Text style={styles.buttonText}>Delete</Text>
          </TouchableOpacity>
        </View>
      </View>

      {renderSection('Personal Information', 'account-details', (
        <View>
          <Text style={styles.detail}>Phone: {farmer?.biodata?.phone || 'N/A'}</Text>
          <Text style={styles.detail}>Age: {farmer?.biodata?.age || 'N/A'}</Text>
          <Text style={styles.detail}>Gender: {farmer?.biodata?.gender || 'N/A'}</Text>
          <Text style={styles.detail}>Address: {farmer?.biodata?.address || 'N/A'}</Text>
        </View>
      ))}

      {renderSection('Farm Details', 'tractor', (
        <View>
          <Text style={styles.detail}>Type: {farmer?.farm?.type || 'N/A'}</Text>
          <Text style={styles.detail}>Size: {farmer?.farm?.size || 'N/A'} {farmer?.farm?.sizeUnit || ''}</Text>
          {farmer?.farm?.coordinates && (
            <View style={styles.mapContainer}>
              <MapView
                style={styles.map}
                initialRegion={{
                  latitude: farmer.farm.coordinates.latitude,
                  longitude: farmer.farm.coordinates.longitude,
                  latitudeDelta: 0.01,
                  longitudeDelta: 0.01,
                }}
              >
                <Marker
                  coordinate={{
                    latitude: farmer.farm.coordinates.latitude,
                    longitude: farmer.farm.coordinates.longitude,
                  }}
                  title={farmer.biodata.name}
                  description="Farm Location"
                />
              </MapView>
            </View>
          )}
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#2E7D32',
  },
  farmerPhoto: {
    width: 120,
    height: 120,
    borderRadius: 60,
    marginBottom: 12,
  },
  photoPlaceholder: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  farmerName: {
    fontSize: 24,
    fontWeight: '600',
    color: 'white',
  },
  section: {
    margin: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginLeft: 8,
    color: '#2E7D32',
  },
  detail: {
    fontSize: 16,
    marginBottom: 8,
    color: '#333',
  },
  errorText: {
    fontSize: 16,
    color: 'red',
    textAlign: 'center',
    marginTop: 20,
  },
  centerContent: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#666',
  },
  buttonContainer: {
    flexDirection: 'row',
    marginTop: 16,
    gap: 12,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    gap: 8,
  },
  updateButton: {
    backgroundColor: '#1976D2',
  },
  deleteButton: {
    backgroundColor: '#D32F2F',
  },
  buttonText: {
    color: 'white',
    fontWeight: '600',
  },
  mapContainer: {
    height: 200,
    marginTop: 8,
    borderRadius: 8,
    overflow: 'hidden',
  },
  map: {
    flex: 1,
  },
});