import { useCallback } from 'react';
import { useAuth } from '../contexts';

/**
 * Custom hook that provides authentication actions with error handling
 * This hook wraps the auth context actions with additional convenience methods
 */
export const useAuthActions = () => {
  const { signIn, signUp, signOut, clearError, refreshUser, error } = useAuth();

  // Sign in with error handling
  const handleSignIn = useCallback(async (email: string, password: string) => {
    try {
      await signIn(email, password);
      return { success: true, error: null };
    } catch (error: any) {
      return { success: false, error };
    }
  }, [signIn]);

  // Sign up with error handling
  const handleSignUp = useCallback(async (email: string, password: string, name: string) => {
    try {
      await signUp(email, password, name);
      return { success: true, error: null };
    } catch (error: any) {
      return { success: false, error };
    }
  }, [signUp]);

  // Sign out with error handling
  const handleSignOut = useCallback(async () => {
    try {
      await signOut();
      return { success: true, error: null };
    } catch (error: any) {
      return { success: false, error };
    }
  }, [signOut]);

  // Refresh user profile with error handling
  const handleRefreshUser = useCallback(async () => {
    try {
      await refreshUser();
      return { success: true, error: null };
    } catch (error: any) {
      return { success: false, error };
    }
  }, [refreshUser]);

  return {
    signIn: handleSignIn,
    signUp: handleSignUp,
    signOut: handleSignOut,
    refreshUser: handleRefreshUser,
    clearError,
    error,
  };
};