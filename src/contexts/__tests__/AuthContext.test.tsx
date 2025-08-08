import React from 'react';
import { render, act, waitFor } from '@testing-library/react-native';
import { AuthProvider, useAuth } from '../AuthContext';
import { supabase } from '../../config/supabase';

// Mock Supabase
jest.mock('../../config/supabase', () => ({
  supabase: {
    auth: {
      getSession: jest.fn(),
      onAuthStateChange: jest.fn(() => ({
        data: { subscription: { unsubscribe: jest.fn() } },
      })),
      signInWithPassword: jest.fn(),
      signUp: jest.fn(),
      signOut: jest.fn(),
    },
    from: jest.fn(() => ({
      select: jest.fn(() => ({
        eq: jest.fn(() => ({
          single: jest.fn(),
        })),
      })),
    })),
  },
}));

// Mock services
jest.mock('../../services', () => ({
  supabaseService: {
    getCurrentSession: jest.fn(),
    signOut: jest.fn(),
    handleError: jest.fn((error) => error),
  },
  authService: {
    getUserProfile: jest.fn(() => Promise.resolve(null)),
    validateEmail: jest.fn(() => true),
    validatePassword: jest.fn(() => ({ isValid: true })),
    validateName: jest.fn(() => ({ isValid: true })),
  },
}));

// Test component that uses the auth context
const TestComponent = () => {
  const { user, isLoading, isOnboarded, error } = useAuth();
  
  return (
    <>
      <div testID="user">{user ? user.name : 'No user'}</div>
      <div testID="loading">{isLoading ? 'Loading' : 'Not loading'}</div>
      <div testID="onboarded">{isOnboarded ? 'Onboarded' : 'Not onboarded'}</div>
      <div testID="error">{error ? error.message : 'No error'}</div>
    </>
  );
};

describe('AuthContext', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should provide initial auth state', async () => {
    const mockGetSession = supabase.auth.getSession as jest.Mock;
    mockGetSession.mockResolvedValue({ data: { session: null }, error: null });

    const { getByTestId } = render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    );

    // Initially should be loading
    expect(getByTestId('loading')).toHaveTextContent('Loading');

    // Wait for initialization to complete
    await waitFor(() => {
      expect(getByTestId('loading')).toHaveTextContent('Not loading');
    });

    expect(getByTestId('user')).toHaveTextContent('No user');
    expect(getByTestId('onboarded')).toHaveTextContent('Not onboarded');
    expect(getByTestId('error')).toHaveTextContent('No error');
  });

  it('should handle authentication state changes', async () => {
    const { authService } = require('../../services');
    const mockGetSession = supabase.auth.getSession as jest.Mock;
    const mockOnAuthStateChange = supabase.auth.onAuthStateChange as jest.Mock;
    
    mockGetSession.mockResolvedValue({ data: { session: null }, error: null });
    authService.getUserProfile.mockResolvedValue({
      id: 'test-user-id',
      name: 'Test User',
      email: 'test@example.com',
      church_id: 'test-church',
      role: 'member',
    });
    
    let authStateCallback: (event: string, session: any) => void;
    mockOnAuthStateChange.mockImplementation((callback) => {
      authStateCallback = callback;
      return { data: { subscription: { unsubscribe: jest.fn() } } };
    });

    const { getByTestId } = render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    );

    // Wait for initial load
    await waitFor(() => {
      expect(getByTestId('loading')).toHaveTextContent('Not loading');
    });

    // Simulate sign in
    const mockSession = {
      user: { id: 'test-user-id', email: 'test@example.com' },
    };

    await act(async () => {
      authStateCallback('SIGNED_IN', mockSession);
    });

    // Wait for user profile to be fetched
    await waitFor(() => {
      expect(authService.getUserProfile).toHaveBeenCalledWith('test-user-id');
    });
  });

  it('should throw error when useAuth is used outside provider', () => {
    // Mock console.error to avoid noise in test output
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation();

    expect(() => {
      render(<TestComponent />);
    }).toThrow('useAuth must be used within an AuthProvider');

    consoleSpy.mockRestore();
  });
});