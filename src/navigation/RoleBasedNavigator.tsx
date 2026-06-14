import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../hooks/useAuth';

// Import screens
import AdminDashboard from '../screens/admin/AdminDashboard';
import AgentDashboard from '../screens/agent/AgentDashboard';
import FarmersList from '../screens/farmers/FarmersList';
import AddFarmerScreen from '../screens/farmers/AddFarmerScreen';
import FarmerDetailsScreen from '../screens/farmers/FarmerDetailsScreen';
import ReportsScreen from '../screens/reports/ReportsScreen';
import ScheduleVisitScreen from '../screens/reports/ScheduleVisitScreen';
import ProfileScreen from '../screens/profile/ProfileScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

const AgentFarmersStack = () => {
  return (
    <Stack.Navigator>
      <Stack.Screen 
        name="FarmersList" 
        component={FarmersList} 
        options={{ headerTitle: 'Farmers' }}
      />
      <Stack.Screen 
        name="AddFarmer" 
        component={AddFarmerScreen} 
        options={{ headerTitle: 'Add Farmer' }}
      />
      <Stack.Screen 
        name="FarmerDetails" 
        component={FarmerDetailsScreen} 
        options={{ headerTitle: 'Farmer Details' }}
      />
    </Stack.Navigator>
  );
};

const AgentReportsStack = () => {
  return (
    <Stack.Navigator>
      <Stack.Screen 
        name="ReportsList" 
        component={ReportsScreen} 
        options={{ headerTitle: 'Reports' }}
      />
      <Stack.Screen 
        name="ScheduleVisit" 
        component={ScheduleVisitScreen} 
        options={{ headerTitle: 'Schedule Visit' }}
      />
    </Stack.Navigator>
  );
};

export function RoleBasedNavigator() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  return (
    <Tab.Navigator
      screenOptions={{
        tabBarActiveTintColor: '#2E7D32',
        tabBarInactiveTintColor: 'gray',
      }}
    >
      <Tab.Screen
        name="Dashboard"
        component={isAdmin ? AdminDashboard : AgentDashboard}
        options={{
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="view-dashboard" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Farmers"
        component={AgentFarmersStack}
        options={{
          headerShown: false,
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="account-group" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Reports"
        component={AgentReportsStack}
        options={{
          headerShown: false,
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="file-chart" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="account-circle" size={size} color={color} />
          ),
        }}
      />
    </Tab.Navigator>
  );
}
