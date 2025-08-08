import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { MainTabParamList } from './types';

// Placeholder screens - will be implemented in later tasks
const GroupsScreen = () => {
  const { View, Text } = require('react-native');
  return (
    <View style={styles.container}>
      <Text style={styles.text}>Groups Screen</Text>
      <Text style={styles.subtitle}>To be implemented in task 9</Text>
    </View>
  );
};

const EventsScreen = () => {
  const { View, Text } = require('react-native');
  return (
    <View style={styles.container}>
      <Text style={styles.text}>Events Screen</Text>
      <Text style={styles.subtitle}>To be implemented in task 12</Text>
    </View>
  );
};

const SocialScreen = () => {
  const { View, Text } = require('react-native');
  return (
    <View style={styles.container}>
      <Text style={styles.text}>Social Screen</Text>
      <Text style={styles.subtitle}>To be implemented in task 14</Text>
    </View>
  );
};

const ProfileScreen = () => {
  const { View, Text } = require('react-native');
  return (
    <View style={styles.container}>
      <Text style={styles.text}>Profile Screen</Text>
      <Text style={styles.subtitle}>To be implemented in task 16</Text>
    </View>
  );
};

const styles = require('react-native').StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
  },
  text: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
  },
});

const Tab = createBottomTabNavigator<MainTabParamList>();

export const MainTabs = () => {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: true,
        tabBarActiveTintColor: '#6366f1',
        tabBarInactiveTintColor: '#9ca3af',
        tabBarStyle: {
          backgroundColor: '#ffffff',
          borderTopWidth: 1,
          borderTopColor: '#e5e7eb',
        },
      }}
    >
      <Tab.Screen 
        name="Groups" 
        component={GroupsScreen}
        options={{
          title: 'Groups',
          tabBarLabel: 'Groups',
        }}
      />
      <Tab.Screen 
        name="Events" 
        component={EventsScreen}
        options={{
          title: 'Events',
          tabBarLabel: 'Events',
        }}
      />
      <Tab.Screen 
        name="Social" 
        component={SocialScreen}
        options={{
          title: 'Social',
          tabBarLabel: 'Social',
        }}
      />
      <Tab.Screen 
        name="Profile" 
        component={ProfileScreen}
        options={{
          title: 'Profile',
          tabBarLabel: 'Profile',
        }}
      />
    </Tab.Navigator>
  );
};