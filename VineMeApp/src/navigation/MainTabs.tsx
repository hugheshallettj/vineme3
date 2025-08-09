import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { MainTabParamList } from './types';
import { GroupsStack } from './GroupsStack';
import { EventsStack } from './EventsStack';
import { ProfileStack } from './ProfileStack';
import { SocialScreen } from '../screens';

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
        component={GroupsStack}
        options={{
          title: 'Groups',
          tabBarLabel: 'Groups',
          headerShown: false, // Let the stack navigator handle headers
        }}
      />
      <Tab.Screen 
        name="Events" 
        component={EventsStack}
        options={{
          title: 'Events',
          tabBarLabel: 'Events',
          headerShown: false, // Let the stack navigator handle headers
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
        component={ProfileStack}
        options={{
          title: 'Profile',
          tabBarLabel: 'Profile',
          headerShown: false, // Let the stack navigator handle headers
        }}
      />
    </Tab.Navigator>
  );
};