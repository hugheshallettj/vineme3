import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { RootNavigator } from './RootNavigator';
import { useAuth } from '../contexts';
import { LoadingScreen } from '../components';

export const NavigationProvider: React.FC = () => {
  const { user, session, isOnboarded, isLoading } = useAuth();
  
  // Show loading screen while initializing authentication
  if (isLoading) {
    return (
      <SafeAreaProvider>
        <LoadingScreen message="Initializing..." />
      </SafeAreaProvider>
    );
  }
  
  // User is authenticated if they have a valid session
  const isAuthenticated = !!session;

  return (
    <SafeAreaProvider>
      <NavigationContainer>
        <RootNavigator 
          isAuthenticated={isAuthenticated}
          isOnboarded={isOnboarded}
        />
      </NavigationContainer>
    </SafeAreaProvider>
  );
};