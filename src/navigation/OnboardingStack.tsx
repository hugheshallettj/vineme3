import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { OnboardingStackParamList } from './types';

// Placeholder screens - will be implemented in later tasks
const WelcomeScreen = () => {
  const { View, Text } = require('react-native');
  return (
    <View style={styles.container}>
      <Text style={styles.text}>Welcome Screen</Text>
      <Text style={styles.subtitle}>To be implemented in task 6</Text>
    </View>
  );
};

const ChurchSelectionScreen = () => {
  const { View, Text } = require('react-native');
  return (
    <View style={styles.container}>
      <Text style={styles.text}>Church Selection Screen</Text>
      <Text style={styles.subtitle}>To be implemented in task 6</Text>
    </View>
  );
};

const InterestsSelectionScreen = () => {
  const { View, Text } = require('react-native');
  return (
    <View style={styles.container}>
      <Text style={styles.text}>Interests Selection Screen</Text>
      <Text style={styles.subtitle}>To be implemented in task 6</Text>
    </View>
  );
};

const PreferencesScreen = () => {
  const { View, Text } = require('react-native');
  return (
    <View style={styles.container}>
      <Text style={styles.text}>Preferences Screen</Text>
      <Text style={styles.subtitle}>To be implemented in task 6</Text>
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