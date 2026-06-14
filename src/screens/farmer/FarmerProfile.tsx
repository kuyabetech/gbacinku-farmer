import React, { useState, useEffect } from 'react';
import { View, ScrollView, StyleSheet, Image, Alert, ActivityIndicator } from 'react-native';
import { Input } from '../../components/Input';
import { Button } from '../../components/Button';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { doc, updateDoc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage } from '../../firebaseConfig';
import { useAuth } from '../../hooks/useAuth';
import { validateFarmerData } from '../../utils/validators';

export const FarmerProfile = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    fullName: '',
    phoneNumber: '',
    location: '',
    primaryCrop: '',
    coordinates: null,
    farmPhotos: [],
    farmSize: '',
    secondaryCrops: '',
    cooperativeName: '',
  });

  useEffect(() => {
    loadLocalData();
    requestPermissions();
  }, []);

  const loadLocalData = async () => {
    try {
      const savedData = await AsyncStorage.getItem(`farmer_${user?.id}`);
      if (savedData) {
        setFormData(JSON.parse(savedData));
      }
    } catch (error) {
      console.error('Error loading local data:', error);
    }
  };

  const requestPermissions = async () => {
    await Location.requestForegroundPermissionsAsync();
    await ImagePicker.requestMediaLibraryPermissionsAsync();
  };

  const captureLocation = async () => {
    try {
      const location = await Location.getCurrentPositionAsync({});
      setFormData(prev => ({
        ...prev,
        coordinates: {
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
        }
      }));
    } catch (error) {
      Alert.alert('Error', 'Failed to capture location');
    }
  };

  const pickImage = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        quality: 0.7,
      });

      if (!result.canceled) {
        setFormData(prev => ({
          ...prev,
          farmPhotos: [...prev.farmPhotos, result.assets[0].uri]
        }));
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to pick image');
    }
  };

  const handleUpdate = async () => {
    try {
      setLoading(true);
      const { isValid, errors } = validateFarmerData(formData);
      
      if (!isValid) {
        Alert.alert('Validation Error', Object.values(errors).join('\n'));
        return;
      }

      // Save locally first
      await AsyncStorage.setItem(`farmer_${user?.id}`, JSON.stringify(formData));

      // If online, sync with Firestore
      if (navigator.onLine) {
        const photoUrls = await Promise.all(
          formData.farmPhotos.map(async (uri) => {
            if (uri.startsWith('http')) return uri;
            const response = await fetch(uri);
            const blob = await response.blob();
            const photoRef = ref(storage, `farms/${user?.id}/${Date.now()}`);
            await uploadBytes(photoRef, blob);
            return getDownloadURL(photoRef);
          })
        );

        await updateDoc(doc(db, 'farmers', user?.id), {
          ...formData,
          farmPhotos: photoUrls,
          updatedAt: new Date(),
        });
      }

      Alert.alert('Success', 'Profile updated successfully');
    } catch (error) {
      Alert.alert('Error', 'Failed to update profile');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <ActivityIndicator size="large" style={styles.loader} />;
  }

  return (
    <ScrollView style={styles.container}>
      <Input
        label="Full Name"
        value={formData.fullName}
        onChangeText={(text) => setFormData({ ...formData, fullName: text })}
      />
      <Input
        label="Phone Number"
        value={formData.phoneNumber}
        onChangeText={(text) => setFormData({ ...formData, phoneNumber: text })}
      />
      <Input
        label="Location"
        value={formData.location}
        onChangeText={(text) => setFormData({ ...formData, location: text })}
      />
      <Input
        label="Primary Crop"
        value={formData.primaryCrop}
        onChangeText={(text) => setFormData({ ...formData, primaryCrop: text })}
      />
      <Input
        label="Farm Size (hectares)"
        value={formData.farmSize}
        onChangeText={(text) => setFormData({ ...prev, farmSize: text })}
        keyboardType="numeric"
      />
      <Input
        label="Secondary Crops"
        value={formData.secondaryCrops}
        onChangeText={(text) => setFormData({ ...prev, secondaryCrops: text })}
      />
      <Input
        label="Cooperative Name"
        value={formData.cooperativeName}
        onChangeText={(text) => setFormData({ ...prev, cooperativeName: text })}
      />

      <Button 
        title="Capture Location" 
        onPress={captureLocation}
        variant="secondary"
      />

      <Button 
        title="Add Farm Photo" 
        onPress={pickImage}
        variant="secondary"
      />

      {formData.farmPhotos.map((photo, index) => (
        <Image 
          key={index}
          source={{ uri: photo }}
          style={styles.photoPreview}
        />
      ))}

      <Button 
        title="Update Profile" 
        onPress={handleUpdate}
        disabled={loading}
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
  },
  loader: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  photoPreview: {
    width: '100%',
    height: 200,
    marginVertical: 10,
    borderRadius: 8,
  },
});
