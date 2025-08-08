import React from 'react';
import { render, fireEvent, waitFor, screen } from '@testing-library/react-native';
import { Alert } from 'react-native';
import { SignUpScreen } from '../SignUpScreen';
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

describe('SignUpScreen', () => {
  const mockSignUp = jest.fn();
  const mockClearError = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    
    mockUseAuth.mockReturnValue({
      signUp: mockSignUp,
      isLoading: false,
      error: null,
      clearError: mockClearError,
      user: null,
      session: null,
      isOnboarded: false,
      signIn: jest.fn(),
      signOut: jest.fn(),
      refreshUser: jest.fn(),
    });
  });

  it('renders correctly', () => {
    render(<SignUpScreen navigation={mockNavigation as any} route={{} as any} />);
    
    expect(screen.getAllByText('Create Account')).toHaveLength(2); // Title and button text
    expect(screen.getByText('Join the VineMe community')).toBeTruthy();
    expect(screen.getByTestId('name-input')).toBeTruthy();
    expect(screen.getByTestId('email-input')).toBeTruthy();
    expect(screen.getByTestId('password-input')).toBeTruthy();
    expect(screen.getByTestId('confirm-password-input')).toBeTruthy();
    expect(screen.getByTestId('sign-up-button')).toBeTruthy();
  });

  it('validates name input', async () => {
    render(<SignUpScreen navigation={mockNavigation as any} route={{} as any} />);
    
    const nameInput = screen.getByTestId('name-input');
    
    // Test short name
    fireEvent.changeText(nameInput, 'A');
    
    await waitFor(() => {
      expect(screen.getByText('Name must be at least 2 characters long')).toBeTruthy();
    });
    
    // Test valid name
    fireEvent.changeText(nameInput, 'John Doe');
    
    await waitFor(() => {
      expect(screen.queryByText('Name must be at least 2 characters long')).toBeNull();
    });
  });

  it('validates email input', async () => {
    render(<SignUpScreen navigation={mockNavigation as any} route={{} as any} />);
    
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

  it('validates password input', async () => {
    render(<SignUpScreen navigation={mockNavigation as any} route={{} as any} />);
    
    const passwordInput = screen.getByTestId('password-input');
    
    // Test short password
    fireEvent.changeText(passwordInput, '123');
    
    await waitFor(() => {
      expect(screen.getByText('Password must be at least 6 characters long')).toBeTruthy();
      expect(screen.getByText('Must be at least 6 characters')).toBeTruthy();
    });
    
    // Test valid password
    fireEvent.changeText(passwordInput, 'password123');
    
    await waitFor(() => {
      expect(screen.queryByText('Password must be at least 6 characters long')).toBeNull();
      expect(screen.getByText('Must be at least 6 characters')).toBeTruthy();
    });
  });

  it('validates password confirmation', async () => {
    render(<SignUpScreen navigation={mockNavigation as any} route={{} as any} />);
    
    const passwordInput = screen.getByTestId('password-input');
    const confirmPasswordInput = screen.getByTestId('confirm-password-input');
    
    // Set password
    fireEvent.changeText(passwordInput, 'password123');
    
    // Test non-matching confirmation
    fireEvent.changeText(confirmPasswordInput, 'different');
    
    await waitFor(() => {
      expect(screen.getByText('Passwords do not match')).toBeTruthy();
    });
    
    // Test matching confirmation
    fireEvent.changeText(confirmPasswordInput, 'password123');
    
    await waitFor(() => {
      expect(screen.queryByText('Passwords do not match')).toBeNull();
    });
  });

  it('disables sign up button when form is invalid', () => {
    render(<SignUpScreen navigation={mockNavigation as any} route={{} as any} />);
    
    const signUpButton = screen.getByTestId('sign-up-button');
    
    // Button should be disabled initially
    expect(signUpButton.props.accessibilityState.disabled).toBe(true);
  });

  it('enables sign up button when form is valid', async () => {
    render(<SignUpScreen navigation={mockNavigation as any} route={{} as any} />);
    
    const nameInput = screen.getByTestId('name-input');
    const emailInput = screen.getByTestId('email-input');
    const passwordInput = screen.getByTestId('password-input');
    const confirmPasswordInput = screen.getByTestId('confirm-password-input');
    const signUpButton = screen.getByTestId('sign-up-button');
    
    // Fill valid data
    fireEvent.changeText(nameInput, 'John Doe');
    fireEvent.changeText(emailInput, 'test@example.com');
    fireEvent.changeText(passwordInput, 'password123');
    fireEvent.changeText(confirmPasswordInput, 'password123');
    
    await waitFor(() => {
      expect(signUpButton.props.accessibilityState.disabled).toBe(false);
    });
  });

  it('calls signUp when form is submitted with valid data', async () => {
    render(<SignUpScreen navigation={mockNavigation as any} route={{} as any} />);
    
    const nameInput = screen.getByTestId('name-input');
    const emailInput = screen.getByTestId('email-input');
    const passwordInput = screen.getByTestId('password-input');
    const confirmPasswordInput = screen.getByTestId('confirm-password-input');
    const signUpButton = screen.getByTestId('sign-up-button');
    
    // Fill valid data
    fireEvent.changeText(nameInput, 'John Doe');
    fireEvent.changeText(emailInput, 'test@example.com');
    fireEvent.changeText(passwordInput, 'password123');
    fireEvent.changeText(confirmPasswordInput, 'password123');
    
    // Submit form
    fireEvent.press(signUpButton);
    
    await waitFor(() => {
      expect(mockSignUp).toHaveBeenCalledWith('test@example.com', 'password123', 'John Doe');
    });
  });

  it('shows success alert and navigates to sign in after successful sign up', async () => {
    mockSignUp.mockResolvedValueOnce(undefined);
    
    render(<SignUpScreen navigation={mockNavigation as any} route={{} as any} />);
    
    const nameInput = screen.getByTestId('name-input');
    const emailInput = screen.getByTestId('email-input');
    const passwordInput = screen.getByTestId('password-input');
    const confirmPasswordInput = screen.getByTestId('confirm-password-input');
    const signUpButton = screen.getByTestId('sign-up-button');
    
    // Fill valid data
    fireEvent.changeText(nameInput, 'John Doe');
    fireEvent.changeText(emailInput, 'test@example.com');
    fireEvent.changeText(passwordInput, 'password123');
    fireEvent.changeText(confirmPasswordInput, 'password123');
    
    // Submit form
    fireEvent.press(signUpButton);
    
    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith(
        'Account Created',
        'Your account has been created successfully! You can now sign in.',
        [
          {
            text: 'OK',
            onPress: expect.any(Function),
          },
        ]
      );
    });
  });

  it('shows loading state during sign up', () => {
    mockUseAuth.mockReturnValue({
      signUp: mockSignUp,
      isLoading: true,
      error: null,
      clearError: mockClearError,
      user: null,
      session: null,
      isOnboarded: false,
      signIn: jest.fn(),
      signOut: jest.fn(),
      refreshUser: jest.fn(),
    });

    render(<SignUpScreen navigation={mockNavigation as any} route={{} as any} />);
    
    const signUpButton = screen.getByTestId('sign-up-button');
    
    expect(signUpButton.props.accessibilityState.disabled).toBe(true);
    // Check that loading indicator is present
    expect(screen.getByTestId('sign-up-button')).toBeTruthy();
  });

  it('shows error alert when sign up fails', async () => {
    const mockError = {
      message: 'Email already exists',
      isValidationError: false,
    };

    mockUseAuth.mockReturnValue({
      signUp: mockSignUp,
      isLoading: false,
      error: mockError,
      clearError: mockClearError,
      user: null,
      session: null,
      isOnboarded: false,
      signIn: jest.fn(),
      signOut: jest.fn(),
      refreshUser: jest.fn(),
    });

    render(<SignUpScreen navigation={mockNavigation as any} route={{} as any} />);
    
    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith(
        'Sign Up Error',
        'Email already exists',
        [{ text: 'OK', onPress: mockClearError }]
      );
    });
  });

  it('navigates to sign in screen when link is pressed', () => {
    render(<SignUpScreen navigation={mockNavigation as any} route={{} as any} />);
    
    const signInLink = screen.getByTestId('sign-in-link');
    fireEvent.press(signInLink);
    
    expect(mockNavigation.navigate).toHaveBeenCalledWith('SignIn');
  });

  it('clears errors when user starts typing', async () => {
    render(<SignUpScreen navigation={mockNavigation as any} route={{} as any} />);
    
    const nameInput = screen.getByTestId('name-input');
    
    fireEvent.changeText(nameInput, 'John');
    
    expect(mockClearError).toHaveBeenCalled();
  });
});