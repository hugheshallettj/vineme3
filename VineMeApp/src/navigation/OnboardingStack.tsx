import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { OnboardingStackParamList } from './types';
import {
  WelcomeScreen,
  ChurchSelectionScreen,
  InterestsSelectionScreen,
  PreferencesScreen,
} from '../screens';

const Stack = createNativeStackNavigator<OnboardingStackParamList>();

export const OnboardingStack = () => {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: true,
      }}
    >
      <Stack.Screen 
        name="Welcome" 
        component={WelcomeScreen}
        options={{ title: 'Welcome to VineMe' }}
      />
      <Stack.Screen 
        name="ChurchSelection" 
        component={ChurchSelectionScreen}
        options={{ title: 'Select Your Church' }}
      />
      <Stack.Screen 
        name="InterestsSelection" 
        component={InterestsSelectionScreen}
        options={{ title: 'Your Interests' }}
      />
      <Stack.Screen 
        name="Preferences" 
        component={PreferencesScreen}
        options={{ title: 'Preferences' }}
      />
    </Stack.Navigator>
  );
};