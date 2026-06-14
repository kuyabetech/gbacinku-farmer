import React from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity, ScrollView } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { MaterialCommunityIcons } from '@expo/vector-icons';

type PhotoType = 'farmer' | 'farm' | 'idProof';

interface PhotoCaptureProps {
  photos: Record<PhotoType, string | string[]>;
  onPhotoCapture: (type: PhotoType, uri: string) => void;
}

export default function PhotoCapture({ photos, onPhotoCapture }: PhotoCaptureProps) {
  const takePhoto = async (type: PhotoType) => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') return;

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.5,
    });

    if (!result.canceled && result.assets[0].uri) {
      onPhotoCapture(type, result.assets[0].uri);
    }
  };

  const renderPhotoSection = (type: PhotoType, title: string) => (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <TouchableOpacity 
        style={styles.captureButton}
        onPress={() => takePhoto(type)}
      >
        <MaterialCommunityIcons name="camera" size={24} color="#2E7D32" />
        <Text style={styles.captureText}>Take Photo</Text>
      </TouchableOpacity>
      {photos[type] && (
        <ScrollView horizontal style={styles.previewScroll}>
          {Array.isArray(photos[type]) ? (
            (photos[type] as string[]).map((uri, index) => (
              <Image key={index} source={{ uri }} style={styles.preview} />
            ))
          ) : (
            <Image source={{ uri: photos[type] as string }} style={styles.preview} />
          )}
        </ScrollView>
      )}
    </View>
  );

  return (
    <View style={styles.container}>
      {renderPhotoSection('farmer', 'Farmer Photo')}
      {renderPhotoSection('farm', 'Farm Photos')}
      {renderPhotoSection('idProof', 'ID Proof')}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16 },
  section: { marginBottom: 16 },
  sectionTitle: { fontSize: 16, fontWeight: '600', marginBottom: 8 },
  captureButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#E8F5E9',
    borderRadius: 8,
  },
  captureText: { marginLeft: 8, color: '#2E7D32' },
  previewScroll: { marginTop: 8 },
  preview: { width: 100, height: 100, borderRadius: 8, marginRight: 8 },
});
