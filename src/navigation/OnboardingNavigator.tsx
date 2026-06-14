import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import OnboardingWelcome from '../screens/onboarding/OnboardingWelcome';
import OnboardingFeatures from '../screens/onboarding/OnboardingFeatures';
import OnboardingGetStarted from '../screens/onboarding/OnboardingGetStarted';

const Stack = createNativeStackNavigator();

export default function OnboardingNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="OnboardingWelcome" component={OnboardingWelcome} />
      <Stack.Screen name="OnboardingFeatures" component={OnboardingFeatures} />
      <Stack.Screen name="OnboardingGetStarted" component={OnboardingGetStarted} />
    </Stack.Navigator>
  );
}
