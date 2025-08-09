import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { EventsScreen, EventDetailScreen } from '../screens';
import { EventsStackParamList } from './types';

const Stack = createNativeStackNavigator<EventsStackParamList>();

export const EventsStack = () => {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: {
          backgroundColor: '#ffffff',
        },
        headerTintColor: '#1e293b',
        headerTitleStyle: {
          fontWeight: '600',
        },
        headerShadowVisible: true,
      }}
    >
      <Stack.Screen
        name="EventsList"
        component={EventsScreen}
        options={{
          title: 'Events',
        }}
      />
      <Stack.Screen
        name="EventDetail"
        component={EventDetailScreen}
        options={{
          title: 'Event Details',
          headerBackTitle: 'Events',
        }}
      />
    </Stack.Navigator>
  );
};