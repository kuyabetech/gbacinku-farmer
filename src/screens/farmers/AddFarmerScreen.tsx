import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, Alert, ActivityIndicator, Image
} from 'react-native';
import * as Location from 'expo-location';
import * as ImagePicker from 'expo-image-picker';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { FarmerService } from '../../services/FarmerService';
import { showToast } from '../../utils/toast';
import { FarmerProfile, FarmType } from '../../types/FarmerTypes';
import PhotoCapture from '../../components/farmers/PhotoCapture';
import LocationPicker from '../../components/farmers/LocationPicker';
import { FormField } from '../../components/common/FormField';

type FormStep = 'biodata' | 'farm' | 'photos' | 'review';

export default function AddFarmerScreen({ navigation }) {
  const [currentStep, setCurrentStep] = useState<FormStep>('biodata');
  const [loading, setLoading] = useState(false);
  const [farmer, setFarmer] = useState<Partial<FarmerProfile>>({
    biodata: { name: '', age: 0, gender: 'male', phone: '' },
    farm: { type: 'crop', size: 0, sizeUnit: 'hectares', coordinates: null },
    photos: {},
    meta: {
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      syncStatus: 'pending'
    }
  });

  const captureLocation = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission denied');
        return;
      }

      const location = await Location.getCurrentPositionAsync({});
      setFarmer(prev => ({
        ...prev,
        farm: {
          ...prev.farm,
          coordinates: {
            latitude: location.coords.latitude,
            longitude: location.coords.longitude,
            accuracy: location.coords.accuracy
          }
        }
      }));
    } catch (error) {
      Alert.alert('Error getting location');
    }
  };

  const validateForm = () => {
    if (!farmer.biodata.name || !farmer.biodata.phone) {
      showToast.error('Name and phone number are required');
      return false;
    }
    if (!farmer.farm.coordinates) {
      showToast.warning('Please capture farm location');
      return false;
    }
    if (!farmer.photos.farmer) {
      showToast.warning('Please take farmer photo');
      return false;
    }
    return true;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;
    
    try {
      setLoading(true);
      
      const farmerId = await FarmerService.registerFarmer({
        ...farmer,
        meta: {
          ...farmer.meta,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          syncStatus: 'pending'
        }
      });

      showToast.success('Farmer registered successfully');
      navigation.goBack();
    } catch (error: any) {
      console.error('Submit error:', error);
      showToast.error(error.message || 'Failed to register farmer');
    } finally {
      setLoading(false);
    }
  };

  const renderBiodataForm = () => (
    <View style={styles.formSection}>
      <FormField
        label="Full Name"
        name="name"
        value={farmer.biodata.name}
        onChangeText={name => setFarmer(prev => ({
          ...prev,
          biodata: { ...prev.biodata, name }
        }))}
      />
      
      <FormField
        label="Age"
        name="age"
        value={farmer.biodata.age?.toString()}
        keyboardType="numeric"
        onChangeText={age => setFarmer(prev => ({
          ...prev,
          biodata: { ...prev.biodata, age: parseInt(age) || 0 }
        }))}
      />

      <FormField
        label="Phone Number"
        name="phone"
        value={farmer.biodata.phone}
        keyboardType="phone-pad"
        onChangeText={phone => setFarmer(prev => ({
          ...prev,
          biodata: { ...prev.biodata, phone }
        }))}
      />

      <FormField
        label="Email (Optional)"
        name="email"
        value={farmer.biodata.email}
        keyboardType="email-address"
        autoCapitalize="none"
        onChangeText={email => setFarmer(prev => ({
          ...prev,
          biodata: { ...prev.biodata, email }
        }))}
      />

      <FormField
        label="Home Address"
        name="address"
        value={farmer.biodata.address}
        multiline
        onChangeText={address => setFarmer(prev => ({
          ...prev,
          biodata: { ...prev.biodata, address }
        }))}
      />

      <FormField
        label="State"
        name="state"
        value={farmer.biodata.state}
        onChangeText={state => setFarmer(prev => ({
          ...prev,
          biodata: { ...prev.biodata, state }
        }))}
      />

      <FormField
        label="Local Government Area"
        name="lga"
        value={farmer.biodata.lga}
        onChangeText={lga => setFarmer(prev => ({
          ...prev,
          biodata: { ...prev.biodata, lga }
        }))}
      />

      <FormField
        label="Town/Village"
        name="town"
        value={farmer.biodata.town}
        onChangeText={town => setFarmer(prev => ({
          ...prev,
          biodata: { ...prev.biodata, town }
        }))}
      />

      <View style={styles.row}>
        <Text style={styles.label}>Gender:</Text>
        {['male', 'female', 'other'].map(gender => (
          <TouchableOpacity
            key={gender}
            style={[
              styles.radioButton,
              farmer.biodata.gender === gender && styles.radioButtonActive
            ]}
            onPress={() => setFarmer(prev => ({
              ...prev,
              biodata: { ...prev.biodata, gender }
            }))}
          >
            <Text style={styles.radioText}>{gender}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  const renderPhotosStep = () => (
    <PhotoCapture
      photos={farmer.photos}
      onPhotoCapture={(type, uri) => {
        setFarmer(prev => ({
          ...prev,
          photos: {
            ...prev.photos,
            [type]: type === 'farm' 
              ? [...(prev.photos[type] || []), uri]
              : uri
          }
        }));
      }}
    />
  );

  const renderFarmDetails = () => (
    <View>
      <View style={styles.farmTypeSelector}>
        {(['crop', 'livestock', 'mixed'] as FarmType[]).map(type => (
          <TouchableOpacity
            key={type}
            style={[
              styles.typeButton,
              farmer.farm.type === type && styles.typeButtonActive
            ]}
            onPress={() => setFarmer(prev => ({
              ...prev,
              farm: { ...prev.farm, type }
            }))}
          >
            <Text style={styles.typeButtonText}>{type.toUpperCase()}</Text>
          </TouchableOpacity>
        ))}
      </View>
      
      <LocationPicker
        coordinates={farmer.farm.coordinates}
        onLocationSelect={(coords) => {
          setFarmer(prev => ({
            ...prev,
            farm: { ...prev.farm, coordinates: coords }
          }));
        }}
      />
      
      <FormField
        label="Farm Size"
        name="size"
        value={farmer.farm.size.toString()}
        keyboardType="numeric"
        onChangeText={size => setFarmer(prev => ({
          ...prev,
          farm: { ...prev.farm, size: parseFloat(size) || 0 }
        }))}
      />
    </View>
  );

  const renderReviewStep = () => (
    <View style={styles.review}>
      {farmer.photos.farmer && (
        <Image 
          source={{ uri: farmer.photos.farmer }}
          style={styles.passportPhoto}
        />
      )}
      
      <View style={styles.reviewSection}>
        <Text style={styles.reviewHeader}>Personal Information</Text>
        {Object.entries(farmer.biodata).map(([key, value]) => (
          value && <Text key={key} style={styles.reviewItem}>
            {key.charAt(0).toUpperCase() + key.slice(1)}: {value}
          </Text>
        ))}
      </View>

      <View style={styles.reviewSection}>
        <Text style={styles.reviewHeader}>Farm Details</Text>
        <Text style={styles.reviewItem}>Type: {farmer.farm.type}</Text>
        <Text style={styles.reviewItem}>Size: {farmer.farm.size} {farmer.farm.sizeUnit}</Text>
        {farmer.farm.coordinates && (
          <Text style={styles.reviewItem}>
            Location: {farmer.farm.coordinates.latitude.toFixed(6)}, 
            {farmer.farm.coordinates.longitude.toFixed(6)}
          </Text>
        )}
      </View>

      <View style={styles.reviewSection}>
        <Text style={styles.reviewHeader}>Photos</Text>
        <Text style={styles.reviewItem}>
          Farmer Photo: {farmer.photos.farmer ? '✓' : '✗'}
        </Text>
        <Text style={styles.reviewItem}>
          Farm Photos: {farmer.photos.farm?.length || 0} uploaded
        </Text>
        <Text style={styles.reviewItem}>
          ID Proof: {farmer.photos.idProof ? '✓' : '✗'}
        </Text>
      </View>

      <TouchableOpacity
        style={[styles.submitButton, loading && styles.submitButtonDisabled]}
        onPress={handleSubmit}
        disabled={loading}
      >
        <Text style={styles.submitButtonText}>
          {loading ? 'Saving...' : 'Submit Registration'}
        </Text>
      </TouchableOpacity>
    </View>
  );

  const handleNavigation = () => {
    const steps: FormStep[] = ['biodata', 'farm', 'photos', 'review'];
    const currentIndex = steps.indexOf(currentStep);
    
    if (currentStep === 'review') {
      handleSubmit();
      return;
    }
    
    setCurrentStep(steps[currentIndex + 1]);
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.stepIndicator}>
        {['biodata', 'farm', 'photos', 'review'].map((step) => (
          <TouchableOpacity
            key={step}
            style={[
              styles.stepDot,
              currentStep === step && styles.stepDotActive
            ]}
            onPress={() => setCurrentStep(step as FormStep)}
          />
        ))}
      </View>

      {currentStep === 'biodata' && renderBiodataForm()}
      {currentStep === 'farm' && renderFarmDetails()}
      {currentStep === 'photos' && renderPhotosStep()}
      {currentStep === 'review' && renderReviewStep()}

      <View style={styles.navigation}>
        {currentStep !== 'biodata' && (
          <TouchableOpacity
            style={[styles.button, styles.secondaryButton]}
            onPress={() => {
              const steps: FormStep[] = ['biodata', 'farm', 'photos', 'review'];
              const currentIndex = steps.indexOf(currentStep);
              setCurrentStep(steps[currentIndex - 1]);
            }}
          >
            <Text style={styles.secondaryButtonText}>Back</Text>
          </TouchableOpacity>
        )}
        
        <TouchableOpacity
          style={[styles.button, currentStep === 'review' && styles.submitButton]}
          onPress={handleNavigation}
        >
          <Text style={styles.buttonText}>
            {currentStep === 'review' ? 'Submit' : 'Next'}
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  button: {
    backgroundColor: '#2E7D32',
    padding: 16,
    borderRadius: 8,
    margin: 16,
    alignItems: 'center',
  },
  buttonText: { color: 'white', fontSize: 16, fontWeight: '600' },
  farmTypeSelector: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 16,
  },
  typeButton: {
    padding: 12,
    borderRadius: 8,
    backgroundColor: '#E8F5E9',
    flex: 1,
    marginHorizontal: 4,
  },
  typeButtonActive: {
    backgroundColor: '#2E7D32',
  },
  typeButtonText: { textAlign: 'center' },
  stepIndicator: {
    flexDirection: 'row',
    justifyContent: 'center',
    padding: 16,
  },
  stepDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#E8F5E9',
    marginHorizontal: 4,
  },
  stepDotActive: {
    backgroundColor: '#2E7D32',
  },
  review: { padding: 16 },
  reviewSection: { marginBottom: 24 },
  reviewHeader: { fontSize: 18, fontWeight: '600', color: '#2E7D32', marginBottom: 8 },
  reviewItem: { fontSize: 16, marginBottom: 4, color: '#333' },
  navigation: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 16,
  },
  secondaryButton: {
    backgroundColor: '#E8F5E9',
  },
  secondaryButtonText: {
    color: '#2E7D32',
  },
  submitButton: {
    backgroundColor: '#2E7D32',
    padding: 16,
    borderRadius: 8,
    marginTop: 24,
    alignItems: 'center',
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  formSection: {
    padding: 16,
    backgroundColor: 'white',
    borderRadius: 8,
    margin: 16,
    elevation: 1,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    paddingHorizontal: 16,
  },
  label: {
    fontSize: 16,
    marginRight: 12,
  },
  radioButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#E8F5E9',
    marginHorizontal: 4,
  },
  radioButtonActive: {
    backgroundColor: '#2E7D32',
  },
  radioText: {
    color: '#2E7D32',
  },
  passportPhoto: {
    width: 120,
    height: 120,
    borderRadius: 60,
    alignSelf: 'center',
    marginBottom: 16,
  },
});
