import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { AuthStackParamList } from './types';

// Placeholder screens - will be implemented in later tasks
const SignInScreen = () => {
  const { View, Text } = require('react-native');
  return (
    <View style={styles.container}>
      <Text style={styles.text}>Sign In Screen</Text>
      <Text style={styles.subtitle}>To be implemented in task 5</Text>
    </View>
  );
};

const SignUpScreen = () => {
  const { View, Text } = require('react-native');
  return (
    <View style={styles.container}>
      <Text style={styles.text}>Sign Up Screen</Text>
      <Text style={styles.subtitle}>To be implemented in task 5</Text>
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

const Stack = createNativeStackNavigator<AuthStackParamList>();

export const AuthStack = () => {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen name="SignIn" component={SignInScreen} />
      <Stack.Screen name="SignUp" component={SignUpScreen} />
    </Stack.Navigator>
  );
};