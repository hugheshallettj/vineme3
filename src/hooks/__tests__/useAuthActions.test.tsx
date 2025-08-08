import { renderHook, act } from '@testing-library/react-native';
import { useAuthActions } from '../useAuthActions';
import { AuthProvider } from '../../contexts';
import React from 'react';

// Mock the auth context
jest.mock('../../contexts', () => ({
  ...jest.requireActual('../../contexts'),
  useAuth: jest.fn(),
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
  },
}));

describe('useAuthActions', () => {
  const mockUseAuth = require('../../contexts').useAuth;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should provide auth actions with error handling', () => {
    const mockAuthContext = {
      signIn: jest.fn(),
      signUp: jest.fn(),
      signOut: jest.fn(),
      clearError: jest.fn(),
      refreshUser: jest.fn(),
      error: null,
    };

    mockUseAuth.mockReturnValue(mockAuthContext);

    const { result } = renderHook(() => useAuthActions());

    expect(result.current).toHaveProperty('signIn');
    expect(result.current).toHaveProperty('signUp');
    expect(result.current).toHaveProperty('signOut');
    expect(result.current).toHaveProperty('refreshUser');
    expect(result.current).toHaveProperty('clearError');
    expect(result.current).toHaveProperty('error');
  });

  it('should handle successful sign in', async () => {
    const mockSignIn = jest.fn().mockResolvedValue(undefined);
    const mockAuthContext = {
      signIn: mockSignIn,
      signUp: jest.fn(),
      signOut: jest.fn(),
      clearError: jest.fn(),
      refreshUser: jest.fn(),
      error: null,
    };

    mockUseAuth.mockReturnValue(mockAuthContext);

    const { result } = renderHook(() => useAuthActions());

    let signInResult;
    await act(async () => {
      signInResult = await result.current.signIn('test@example.com', 'password');
    });

    expect(mockSignIn).toHaveBeenCalledWith('test@example.com', 'password');
    expect(signInResult).toEqual({ success: true, error: null });
  });

  it('should handle sign in error', async () => {
    const mockError = { message: 'Invalid credentials' };
    const mockSignIn = jest.fn().mockRejectedValue(mockError);
    const mockAuthContext = {
      signIn: mockSignIn,
      signUp: jest.fn(),
      signOut: jest.fn(),
      clearError: jest.fn(),
      refreshUser: jest.fn(),
      error: null,
    };

    mockUseAuth.mockReturnValue(mockAuthContext);

    const { result } = renderHook(() => useAuthActions());

    let signInResult;
    await act(async () => {
      signInResult = await result.current.signIn('test@example.com', 'wrongpassword');
    });

    expect(mockSignIn).toHaveBeenCalledWith('test@example.com', 'wrongpassword');
    expect(signInResult).toEqual({ success: false, error: mockError });
  });

  it('should handle successful sign up', async () => {
    const mockSignUp = jest.fn().mockResolvedValue(undefined);
    const mockAuthContext = {
      signIn: jest.fn(),
      signUp: mockSignUp,
      signOut: jest.fn(),
      clearError: jest.fn(),
      refreshUser: jest.fn(),
      error: null,
    };

    mockUseAuth.mockReturnValue(mockAuthContext);

    const { result } = renderHook(() => useAuthActions());

    let signUpResult;
    await act(async () => {
      signUpResult = await result.current.signUp('test@example.com', 'password', 'Test User');
    });

    expect(mockSignUp).toHaveBeenCalledWith('test@example.com', 'password', 'Test User');
    expect(signUpResult).toEqual({ success: true, error: null });
  });

  it('should handle sign out', async () => {
    const mockSignOut = jest.fn().mockResolvedValue(undefined);
    const mockAuthContext = {
      signIn: jest.fn(),
      signUp: jest.fn(),
      signOut: mockSignOut,
      clearError: jest.fn(),
      refreshUser: jest.fn(),
      error: null,
    };

    mockUseAuth.mockReturnValue(mockAuthContext);

    const { result } = renderHook(() => useAuthActions());

    let signOutResult;
    await act(async () => {
      signOutResult = await result.current.signOut();
    });

    expect(mockSignOut).toHaveBeenCalled();
    expect(signOutResult).toEqual({ success: true, error: null });
  });
});