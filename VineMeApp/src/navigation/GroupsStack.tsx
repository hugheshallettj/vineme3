import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { GroupsStackParamList } from './types';
import { GroupsScreen } from '../screens/GroupsScreen';
import { GroupDetailScreen } from '../screens/GroupDetailScreen';
import { GroupManagementScreen } from '../screens/GroupManagementScreen';

const Stack = createNativeStackNavigator<GroupsStackParamList>();

export const GroupsStack = () => {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: true,
        headerStyle: {
          backgroundColor: '#ffffff',
        },
        headerTintColor: '#1e293b',
        headerTitleStyle: {
          fontWeight: '600',
        },
      }}
    >
      <Stack.Screen 
        name="GroupsList" 
        component={GroupsScreen}
        options={{
          title: 'Groups',
          headerShown: false, // Let the tab navigator handle the header
        }}
      />
      <Stack.Screen 
        name="GroupDetail" 
        component={GroupDetailScreen}
        options={{
          title: 'Group Details',
        }}
      />
      <Stack.Screen 
        name="GroupManagement" 
        component={GroupManagementScreen}
        options={{
          title: 'Manage Group',
        }}
      />
    </Stack.Navigator>
  );
};