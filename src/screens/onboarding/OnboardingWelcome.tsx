import React from 'react';
import { View, Text, StyleSheet, Button, Image } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

type Props = NativeStackScreenProps<any, any>;

export default function OnboardingWelcome({ navigation }: Props) {
  return (
    <View style={styles.container}>
      <Image source={require('../../../assets/images/onboarding-1.png')} style={styles.image} />
      <Text style={styles.title}>Welcome to Gbacinku Farmers</Text>
      <Text style={styles.subtitle}>Connect with local farmers and grow your business.</Text>
      <View style={styles.actions}>
        <Button title="Skip" onPress={() => navigation.replace('Auth' as any)} />
        <Button title="Next" onPress={() => navigation.navigate('OnboardingFeatures' as any)} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF' },
  image: { width: 220, height: 220, marginBottom: 20, resizeMode: 'contain' },
  title: { fontSize: 22, fontWeight: '700', color: '#2E7D32', marginBottom: 8, textAlign: 'center' },
  subtitle: { fontSize: 16, color: '#1B5E20', textAlign: 'center', marginBottom: 20 },
  actions: { flexDirection: 'row', width: '100%', justifyContent: 'space-between' },
});
