import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { RootStackParamList } from './types';
import { AuthStack } from './AuthStack';
import { OnboardingStack } from './OnboardingStack';
import { MainTabs } from './MainTabs';

const Stack = createNativeStackNavigator<RootStackParamList>();

interface RootNavigatorProps {
  isAuthenticated: boolean;
  isOnboarded: boolean;
}

export const RootNavigator: React.FC<RootNavigatorProps> = ({
  isAuthenticated,
  isOnboarded,
}) => {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
      }}
    >
      {!isAuthenticated ? (
        // User is not authenticated - show auth stack
        <Stack.Screen name="Auth" component={AuthStack} />
      ) : !isOnboarded ? (
        // User is authenticated but not onboarded - show onboarding stack
        <Stack.Screen name="Onboarding" component={OnboardingStack} />
      ) : (
        // User is authenticated and onboarded - show main app
        <Stack.Screen name="Main" component={MainTabs} />
      )}
    </Stack.Navigator>
  );
};