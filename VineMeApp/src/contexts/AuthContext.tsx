import React, { createContext, useContext, useEffect, useReducer, ReactNode } from 'react';
import { Session } from '@supabase/supabase-js';
import { supabase } from '../config/supabase';
import { User } from '../types';
import { supabaseService, authService, ServiceError } from '../services';

// Authentication state interface
export interface AuthState {
  user: User | null;
  session: Session | null;
  isLoading: boolean;
  isOnboarded: boolean;
  error: ServiceError | null;
}

// Authentication actions
type AuthAction =
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_SESSION'; payload: { session: Session | null; user: User | null } }
  | { type: 'SET_USER'; payload: User | null }
  | { type: 'SET_ONBOARDED'; payload: boolean }
  | { type: 'SET_ERROR'; payload: ServiceError | null }
  | { type: 'SIGN_OUT' };

// Authentication context interface
export interface AuthContextType {
  // State
  user: User | null;
  session: Session | null;
  isLoading: boolean;
  isOnboarded: boolean;
  error: ServiceError | null;
  
  // Actions
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, name: string) => Promise<void>;
  signOut: () => Promise<void>;
  clearError: () => void;
  refreshUser: () => Promise<void>;
}

// Initial state
const initialState: AuthState = {
  user: null,
  session: null,
  isLoading: true,
  isOnboarded: false,
  error: null,
};

// Auth reducer
const authReducer = (state: AuthState, action: AuthAction): AuthState => {
  switch (action.type) {
    case 'SET_LOADING':
      return { ...state, isLoading: action.payload };
    
    case 'SET_SESSION':
      return {
        ...state,
        session: action.payload.session,
        user: action.payload.user,
        isLoading: false,
        error: null,
      };
    
    case 'SET_USER':
      return {
        ...state,
        user: action.payload,
        isOnboarded: action.payload ? !!action.payload.name && !!action.payload.church_id : false,
      };
    
    case 'SET_ONBOARDED':
      return { ...state, isOnboarded: action.payload };
    
    case 'SET_ERROR':
      return { ...state, error: action.payload, isLoading: false };
    
    case 'SIGN_OUT':
      return {
        ...initialState,
        isLoading: false,
      };
    
    default:
      return state;
  }
};

// Create context
const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Auth provider props
interface AuthProviderProps {
  children: ReactNode;
}

// Auth provider component
export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [state, dispatch] = useReducer(authReducer, initialState);

  // Initialize auth state on mount
  useEffect(() => {
    initializeAuth();
    
    // Listen for auth state changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        console.log('Auth state changed:', event, session?.user?.id);
        
        if (event === 'SIGNED_IN' && session) {
          await handleSessionChange(session);
        } else if (event === 'SIGNED_OUT') {
          dispatch({ type: 'SIGN_OUT' });
        } else if (event === 'TOKEN_REFRESHED' && session) {
          await handleSessionChange(session);
        }
      }
    );

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  // Initialize authentication state
  const initializeAuth = async () => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });
      
      const session = await supabaseService.getCurrentSession();
      
      if (session) {
        await handleSessionChange(session);
      } else {
        dispatch({ type: 'SET_SESSION', payload: { session: null, user: null } });
      }
    } catch (error) {
      console.error('Error initializing auth:', error);
      dispatch({ type: 'SET_ERROR', payload: error as ServiceError });
    }
  };

  // Handle session changes
  const handleSessionChange = async (session: Session) => {
    try {
      const supabaseUser = session.user;
      
      if (supabaseUser) {
        // Fetch user profile from database
        const userProfile = await fetchUserProfile(supabaseUser.id);
        
        dispatch({
          type: 'SET_SESSION',
          payload: { session, user: userProfile },
        });
      } else {
        dispatch({ type: 'SET_SESSION', payload: { session, user: null } });
      }
    } catch (error) {
      console.error('Error handling session change:', error);
      dispatch({ type: 'SET_ERROR', payload: error as ServiceError });
    }
  };

  // Fetch user profile from database
  const fetchUserProfile = async (userId: string): Promise<User | null> => {
    try {
      return await authService.getUserProfile(userId);
    } catch (error) {
      throw error;
    }
  };

  // Sign in function
  const signIn = async (email: string, password: string): Promise<void> => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });
      dispatch({ type: 'SET_ERROR', payload: null });

      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });

      if (error) {
        throw { message: error.message || 'Sign in failed', isAuthError: true };
      }

      // Session change will be handled by the auth state listener
    } catch (error) {
      dispatch({ type: 'SET_ERROR', payload: error as ServiceError });
      throw error;
    }
  };

  // Sign up function
  const signUp = async (email: string, password: string, name: string): Promise<void> => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });
      dispatch({ type: 'SET_ERROR', payload: null });

      // Validate inputs using AuthService
      if (!authService.validateEmail(email)) {
        throw { message: 'Please enter a valid email address', isValidationError: true };
      }

      const passwordValidation = authService.validatePassword(password);
      if (!passwordValidation.isValid) {
        throw { message: passwordValidation.message, isValidationError: true };
      }

      const nameValidation = authService.validateName(name);
      if (!nameValidation.isValid) {
        throw { message: nameValidation.message, isValidationError: true };
      }

      const { data, error } = await supabase.auth.signUp({
        email: email.trim().toLowerCase(),
        password,
        options: {
          data: {
            name: name.trim(),
          },
        },
      });

      if (error) {
        throw { message: error.message || 'Sign up failed', isAuthError: true };
      }

      // If user is created but needs email confirmation
      if (data.user && !data.session) {
        // User needs to confirm email
        dispatch({ type: 'SET_LOADING', payload: false });
        return;
      }

      // Session change will be handled by the auth state listener
    } catch (error) {
      const serviceError = error as ServiceError;
      dispatch({ type: 'SET_ERROR', payload: serviceError });
      throw serviceError;
    }
  };

  // Sign out function
  const signOut = async (): Promise<void> => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });
      
      await supabaseService.signOut();
      
      // State will be updated by the auth state listener
    } catch (error) {
      console.error('Error signing out:', error);
      dispatch({ type: 'SET_ERROR', payload: error as ServiceError });
      throw error;
    }
  };

  // Clear error function
  const clearError = (): void => {
    dispatch({ type: 'SET_ERROR', payload: null });
  };

  // Refresh user profile
  const refreshUser = async (): Promise<void> => {
    try {
      if (!state.session?.user?.id) {
        return;
      }

      const userProfile = await fetchUserProfile(state.session.user.id);
      dispatch({ type: 'SET_USER', payload: userProfile });
    } catch (error) {
      console.error('Error refreshing user:', error);
      dispatch({ type: 'SET_ERROR', payload: error as ServiceError });
    }
  };

  // Context value
  const contextValue: AuthContextType = {
    // State
    user: state.user,
    session: state.session,
    isLoading: state.isLoading,
    isOnboarded: state.isOnboarded,
    error: state.error,
    
    // Actions
    signIn,
    signUp,
    signOut,
    clearError,
    refreshUser,
  };

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
};

// Custom hook to use auth context
export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  
  return context;
};

// Export context for testing purposes
export { AuthContext };