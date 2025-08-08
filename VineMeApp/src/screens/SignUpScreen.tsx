import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import { authService } from '../services/authService';
import { AuthStackScreenProps } from '../navigation/types';

type Props = AuthStackScreenProps<'SignUp'>;

export const SignUpScreen: React.FC<Props> = ({ navigation }) => {
  const { signUp, isLoading, error, clearError } = useAuth();
  
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  
  const [nameError, setNameError] = useState('');
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [confirmPasswordError, setConfirmPasswordError] = useState('');
  
  const [isFormValid, setIsFormValid] = useState(false);

  // Clear errors when component mounts or when user starts typing
  useEffect(() => {
    clearError();
  }, [clearError]);

  // Validate form whenever inputs change
  useEffect(() => {
    validateForm();
  }, [name, email, password, confirmPassword]);

  // Show error alert when auth error occurs
  useEffect(() => {
    if (error && !error.isValidationError) {
      Alert.alert(
        'Sign Up Error',
        error.message || 'An error occurred while creating your account. Please try again.',
        [{ text: 'OK', onPress: clearError }]
      );
    }
  }, [error, clearError]);

  const validateName = (name: string): boolean => {
    const validation = authService.validateName(name);
    
    if (!validation.isValid) {
      setNameError(validation.message || 'Name is invalid');
      return false;
    } else {
      setNameError('');
      return true;
    }
  };

  const validateEmail = (email: string): boolean => {
    const isValid = authService.validateEmail(email);
    
    if (!email.trim()) {
      setEmailError('Email is required');
      return false;
    } else if (!isValid) {
      setEmailError('Please enter a valid email address');
      return false;
    } else {
      setEmailError('');
      return true;
    }
  };

  const validatePassword = (password: string): boolean => {
    const validation = authService.validatePassword(password);
    
    if (!validation.isValid) {
      setPasswordError(validation.message || 'Password is invalid');
      return false;
    } else {
      setPasswordError('');
      return true;
    }
  };

  const validateConfirmPassword = (confirmPassword: string, password: string): boolean => {
    if (!confirmPassword) {
      setConfirmPasswordError('Please confirm your password');
      return false;
    } else if (confirmPassword !== password) {
      setConfirmPasswordError('Passwords do not match');
      return false;
    } else {
      setConfirmPasswordError('');
      return true;
    }
  };

  const validateForm = (): void => {
    const isNameValid = name ? validateName(name) : true;
    const isEmailValid = email ? validateEmail(email) : true;
    const isPasswordValid = password ? validatePassword(password) : true;
    const isConfirmPasswordValid = confirmPassword ? validateConfirmPassword(confirmPassword, password) : true;
    
    const hasRequiredFields = name.trim() && email.trim() && password && confirmPassword;
    
    setIsFormValid(!!(
      isNameValid && 
      isEmailValid && 
      isPasswordValid && 
      isConfirmPasswordValid && 
      hasRequiredFields
    ));
  };

  const handleNameChange = (text: string): void => {
    setName(text);
    if (text.trim()) {
      validateName(text);
    } else {
      setNameError('');
    }
    clearError();
  };

  const handleEmailChange = (text: string): void => {
    setEmail(text);
    if (text.trim()) {
      validateEmail(text);
    } else {
      setEmailError('');
    }
    clearError();
  };

  const handlePasswordChange = (text: string): void => {
    setPassword(text);
    if (text) {
      validatePassword(text);
      // Re-validate confirm password if it's already filled
      if (confirmPassword) {
        validateConfirmPassword(confirmPassword, text);
      }
    } else {
      setPasswordError('');
    }
    clearError();
  };

  const handleConfirmPasswordChange = (text: string): void => {
    setConfirmPassword(text);
    if (text) {
      validateConfirmPassword(text, password);
    } else {
      setConfirmPasswordError('');
    }
    clearError();
  };

  const handleSignUp = async (): Promise<void> => {
    if (!isFormValid) {
      validateName(name);
      validateEmail(email);
      validatePassword(password);
      validateConfirmPassword(confirmPassword, password);
      return;
    }

    try {
      await signUp(email, password, name);
      
      // Show success message
      Alert.alert(
        'Account Created',
        'Your account has been created successfully! You can now sign in.',
        [
          {
            text: 'OK',
            onPress: () => navigation.navigate('SignIn'),
          },
        ]
      );
    } catch (error) {
      // Error handling is done in useEffect above
      console.error('Sign up error:', error);
    }
  };

  const navigateToSignIn = (): void => {
    navigation.navigate('SignIn');
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContainer}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.content}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.title}>Create Account</Text>
            <Text style={styles.subtitle}>Join the VineMe community</Text>
          </View>

          {/* Form */}
          <View style={styles.form}>
            {/* Name Input */}
            <View style={styles.inputContainer}>
              <Text style={styles.label}>Full Name</Text>
              <TextInput
                style={[
                  styles.input,
                  nameError ? styles.inputError : null,
                ]}
                value={name}
                onChangeText={handleNameChange}
                placeholder="Enter your full name"
                placeholderTextColor="#999"
                autoCapitalize="words"
                editable={!isLoading}
                testID="name-input"
              />
              {nameError ? (
                <Text style={styles.errorText}>{nameError}</Text>
              ) : null}
            </View>

            {/* Email Input */}
            <View style={styles.inputContainer}>
              <Text style={styles.label}>Email</Text>
              <TextInput
                style={[
                  styles.input,
                  emailError ? styles.inputError : null,
                ]}
                value={email}
                onChangeText={handleEmailChange}
                placeholder="Enter your email"
                placeholderTextColor="#999"
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                editable={!isLoading}
                testID="email-input"
              />
              {emailError ? (
                <Text style={styles.errorText}>{emailError}</Text>
              ) : null}
            </View>

            {/* Password Input */}
            <View style={styles.inputContainer}>
              <Text style={styles.label}>Password</Text>
              <TextInput
                style={[
                  styles.input,
                  passwordError ? styles.inputError : null,
                ]}
                value={password}
                onChangeText={handlePasswordChange}
                placeholder="Create a password"
                placeholderTextColor="#999"
                secureTextEntry
                editable={!isLoading}
                testID="password-input"
              />
              {passwordError ? (
                <Text style={styles.errorText}>{passwordError}</Text>
              ) : null}
              <Text style={styles.helperText}>
                Must be at least 6 characters
              </Text>
            </View>

            {/* Confirm Password Input */}
            <View style={styles.inputContainer}>
              <Text style={styles.label}>Confirm Password</Text>
              <TextInput
                style={[
                  styles.input,
                  confirmPasswordError ? styles.inputError : null,
                ]}
                value={confirmPassword}
                onChangeText={handleConfirmPasswordChange}
                placeholder="Confirm your password"
                placeholderTextColor="#999"
                secureTextEntry
                editable={!isLoading}
                testID="confirm-password-input"
              />
              {confirmPasswordError ? (
                <Text style={styles.errorText}>{confirmPasswordError}</Text>
              ) : null}
            </View>

            {/* Sign Up Button */}
            <TouchableOpacity
              style={[
                styles.signUpButton,
                (!isFormValid || isLoading) ? styles.buttonDisabled : null,
              ]}
              onPress={handleSignUp}
              disabled={!isFormValid || isLoading}
              testID="sign-up-button"
            >
              {isLoading ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <Text style={styles.signUpButtonText}>Create Account</Text>
              )}
            </TouchableOpacity>
          </View>

          {/* Footer */}
          <View style={styles.footer}>
            <Text style={styles.footerText}>Already have an account? </Text>
            <TouchableOpacity
              onPress={navigateToSignIn}
              disabled={isLoading}
              testID="sign-in-link"
            >
              <Text style={styles.linkText}>Sign In</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  scrollContainer: {
    flexGrow: 1,
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 60,
    paddingBottom: 40,
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
  },
  form: {
    flex: 1,
  },
  inputContainer: {
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    backgroundColor: '#f9f9f9',
  },
  inputError: {
    borderColor: '#e74c3c',
    backgroundColor: '#fdf2f2',
  },
  errorText: {
    color: '#e74c3c',
    fontSize: 14,
    marginTop: 4,
  },
  helperText: {
    color: '#666',
    fontSize: 12,
    marginTop: 4,
  },
  signUpButton: {
    backgroundColor: '#8b5cf6',
    borderRadius: 8,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 20,
  },
  buttonDisabled: {
    backgroundColor: '#ccc',
  },
  signUpButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 20,
  },
  footerText: {
    fontSize: 16,
    color: '#666',
  },
  linkText: {
    fontSize: 16,
    color: '#8b5cf6',
    fontWeight: '600',
  },
});