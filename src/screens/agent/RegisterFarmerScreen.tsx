import React, { useState } from 'react';
import { View, ScrollView, StyleSheet, Alert, TouchableOpacity, Text, ActivityIndicator } from 'react-native';
// fixed imports: use the Input component created under components/common
import { Input } from '../../components/common/Input';
import { FarmerService } from '../../services/farmerService';
import { useAuth } from '../../hooks/useAuth';
import { showToast } from '../../utils/toast';

const initialFormState = {
  fullName: '',
  phoneNumber: '',
  location: '',
  crops: '',
};

export const RegisterFarmerScreen = ({ navigation }: any) => {
  const { user } = useAuth();
  const [formData, setFormData] = useState(initialFormState);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    // Map simple form to FarmerService expected shape
    const payload = {
      biodata: {
        name: formData.fullName,
        phone: formData.phoneNumber,
        // optional fields left empty
      },
      farm: {
        type: 'mixed', // default, can be adjusted by extended form
        size: 0,
        sizeUnit: 'hectares',
        coordinates: null,
        location: formData.location || '',
      },
      photos: {},
      meta: {},
      crops: formData.crops ? formData.crops.split(',').map(s => s.trim()) : [],
    };

    try {
      setLoading(true);
      const id = await FarmerService.registerFarmer(payload as any);
      setLoading(false);
      setFormData(initialFormState); // Reset form
      showToast.success('Farmer registered');
      Alert.alert('Success', `Farmer registered (id: ${id})`, [
        { text: 'OK', onPress: () => navigation.goBack?.() },
      ]);
    } catch (error: any) {
      setLoading(false);
      console.error('Register error:', error);
      showToast.error(error?.message || 'Failed to register farmer');
      Alert.alert('Error', error?.message || 'Failed to register farmer');
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 24 }}>
      <Input
        label="Farmer's Full Name"
        value={formData.fullName}
        onChangeText={(text) => setFormData({ ...formData, fullName: text })}
      />
      <Input
        label="Phone Number"
        value={formData.phoneNumber}
        onChangeText={(text) => setFormData({ ...formData, phoneNumber: text })}
        keyboardType="phone-pad"
      />
      <Input
        label="Location"
        value={formData.location}
        onChangeText={(text) => setFormData({ ...formData, location: text })}
      />
      <Input
        label="Crops (comma-separated)"
        value={formData.crops}
        onChangeText={(text) => setFormData({ ...formData, crops: text })}
      />

      <View style={{ marginTop: 12, paddingHorizontal: 16 }}>
        <TouchableOpacity
          style={styles.submitButton}
          onPress={handleSubmit}
          disabled={loading}
        >
          {loading ? <ActivityIndicator color="white" /> : <Text style={styles.submitButtonText}>Register Farmer</Text>}
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
  },
  submitButton: {
    backgroundColor: '#2E7D32',
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  submitButtonText: {
    color: '#fff',
    fontWeight: '600',
  },
});
