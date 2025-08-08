import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { RootNavigator } from './RootNavigator';

interface NavigationProviderProps {
  isAuthenticated: boolean;
  isOnboarded: boolean;
}

export const NavigationProvider: React.FC<NavigationProviderProps> = ({
  isAuthenticated,
  isOnboarded,
}) => {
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