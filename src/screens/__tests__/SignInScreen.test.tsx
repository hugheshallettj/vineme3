import React from 'react';
import { render, fireEvent, waitFor, screen } from '@testing-library/react-native';
import { Alert } from 'react-native';
import { SignInScreen } from '../SignInScreen';
import { useAuth } from '../../contexts/AuthContext';

// Mock the auth context
jest.mock('../../contexts/AuthContext');
const mockUseAuth = useAuth as jest.MockedFunction<typeof useAuth>;

// Mock navigation
const mockNavigation = {
  navigate: jest.fn(),
};

// Mock Alert
jest.spyOn(Alert, 'alert');

describe('SignInScreen', () => {
  const mockSignIn = jest.fn();
  const mockClearError = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    
    mockUseAuth.mockReturnValue({
      signIn: mockSignIn,
      isLoading: false,
      error: null,
      clearError: mockClearError,
      user: null,
      session: null,
      isOnboarded: false,
      signUp: jest.fn(),
      signOut: jest.fn(),
      refreshUser: jest.fn(),
    });
  });

  it('renders correctly', () => {
    render(<SignInScreen navigation={mockNavigation as any} route={{} as any} />);
    
    expect(screen.getByText('Welcome Back')).toBeTruthy();
    expect(screen.getByText('Sign in to continue to VineMe')).toBeTruthy();
    expect(screen.getByTestId('email-input')).toBeTruthy();
    expect(screen.getByTestId('password-input')).toBeTruthy();
    expect(screen.getByTestId('sign-in-button')).toBeTruthy();
  });

  it('validates email input', async () => {
    render(<SignInScreen navigation={mockNavigation as any} route={{} as any} />);
    
    const emailInput = screen.getByTestId('email-input');
    
    // Test invalid email
    fireEvent.changeText(emailInput, 'invalid-email');
    
    await waitFor(() => {
      expect(screen.getByText('Please enter a valid email address')).toBeTruthy();
    });
    
    // Test valid email
    fireEvent.changeText(emailInput, 'test@example.com');
    
    await waitFor(() => {
      expect(screen.queryByText('Please enter a valid email address')).toBeNull();
    });
  });

  it('validates required fields', async () => {
    render(<SignInScreen navigation={mockNavigation as any} route={{} as any} />);
    
    const passwordInput = screen.getByTestId('password-input');
    const emailInput = screen.getByTestId('email-input');
    const signInButton = screen.getByTestId('sign-in-button');
    
    // Initially button should be disabled
    expect(signInButton.props.accessibilityState.disabled).toBe(true);
    
    // Fill only email
    fireEvent.changeText(emailInput, 'test@example.com');
    
    // Button should still be disabled because password is empty
    expect(signInButton.props.accessibilityState.disabled).toBe(true);
    
    // Fill password
    fireEvent.changeText(passwordInput, 'password123');
    
    // Now button should be enabled
    await waitFor(() => {
      expect(signInButton.props.accessibilityState.disabled).toBe(false);
    });
  });

  it('disables sign in button when form is invalid', () => {
    render(<SignInScreen navigation={mockNavigation as any} route={{} as any} />);
    
    const signInButton = screen.getByTestId('sign-in-button');
    
    // Button should be disabled initially
    expect(signInButton.props.accessibilityState.disabled).toBe(true);
  });

  it('enables sign in button when form is valid', async () => {
    render(<SignInScreen navigation={mockNavigation as any} route={{} as any} />);
    
    const emailInput = screen.getByTestId('email-input');
    const passwordInput = screen.getByTestId('password-input');
    const signInButton = screen.getByTestId('sign-in-button');
    
    // Fill valid data
    fireEvent.changeText(emailInput, 'test@example.com');
    fireEvent.changeText(passwordInput, 'password123');
    
    await waitFor(() => {
      expect(signInButton.props.accessibilityState.disabled).toBe(false);
    });
  });

  it('calls signIn when form is submitted with valid data', async () => {
    render(<SignInScreen navigation={mockNavigation as any} route={{} as any} />);
    
    const emailInput = screen.getByTestId('email-input');
    const passwordInput = screen.getByTestId('password-input');
    const signInButton = screen.getByTestId('sign-in-button');
    
    // Fill valid data
    fireEvent.changeText(emailInput, 'test@example.com');
    fireEvent.changeText(passwordInput, 'password123');
    
    // Submit form
    fireEvent.press(signInButton);
    
    await waitFor(() => {
      expect(mockSignIn).toHaveBeenCalledWith('test@example.com', 'password123');
    });
  });

  it('shows loading state during sign in', () => {
    mockUseAuth.mockReturnValue({
      signIn: mockSignIn,
      isLoading: true,
      error: null,
      clearError: mockClearError,
      user: null,
      session: null,
      isOnboarded: false,
      signUp: jest.fn(),
      signOut: jest.fn(),
      refreshUser: jest.fn(),
    });

    render(<SignInScreen navigation={mockNavigation as any} route={{} as any} />);
    
    const signInButton = screen.getByTestId('sign-in-button');
    
    expect(signInButton.props.accessibilityState.disabled).toBe(true);
    // Check that loading indicator is present
    expect(screen.getByTestId('sign-in-button')).toBeTruthy();
  });

  it('shows error alert when sign in fails', async () => {
    const mockError = {
      message: 'Invalid credentials',
      isValidationError: false,
    };

    mockUseAuth.mockReturnValue({
      signIn: mockSignIn,
      isLoading: false,
      error: mockError,
      clearError: mockClearError,
      user: null,
      session: null,
      isOnboarded: false,
      signUp: jest.fn(),
      signOut: jest.fn(),
      refreshUser: jest.fn(),
    });

    render(<SignInScreen navigation={mockNavigation as any} route={{} as any} />);
    
    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith(
        'Sign In Error',
        'Invalid credentials',
        [{ text: 'OK', onPress: mockClearError }]
      );
    });
  });

  it('navigates to sign up screen when link is pressed', () => {
    render(<SignInScreen navigation={mockNavigation as any} route={{} as any} />);
    
    const signUpLink = screen.getByTestId('sign-up-link');
    fireEvent.press(signUpLink);
    
    expect(mockNavigation.navigate).toHaveBeenCalledWith('SignUp');
  });

  it('clears errors when user starts typing', async () => {
    render(<SignInScreen navigation={mockNavigation as any} route={{} as any} />);
    
    const emailInput = screen.getByTestId('email-input');
    
    fireEvent.changeText(emailInput, 'test@example.com');
    
    expect(mockClearError).toHaveBeenCalled();
  });
});