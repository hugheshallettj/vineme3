/**
 * VineMe Mobile App
 * Main App Component
 *
 * @format
 */

import React from 'react';
import { StatusBar, useColorScheme } from 'react-native';
import { NavigationProvider } from './src/navigation';

function App(): React.JSX.Element {
  const isDarkMode = useColorScheme() === 'dark';

  // TODO: Replace with actual authentication state from AuthProvider (Task 4)
  // For now, defaulting to unauthenticated to show auth stack
  const isAuthenticated = false;
  const isOnboarded = false;

  return (
    <>
      <StatusBar
        barStyle={isDarkMode ? 'light-content' : 'dark-content'}
        backgroundColor={isDarkMode ? '#1a1a1a' : '#ffffff'}
      />
      <NavigationProvider 
        isAuthenticated={isAuthenticated}
        isOnboarded={isOnboarded}
      />
    </>
  );
}

export default App;
