# Authentication Context

This directory contains the authentication context and related functionality for the VineMe mobile app.

## Overview

The authentication system provides:
- User authentication with Supabase Auth
- User profile management
- Onboarding status tracking
- Secure token storage using AsyncStorage
- Automatic session management and refresh

## Components

### AuthContext
The main authentication context that manages user state and provides authentication actions.

**State:**
- `user`: Current user profile from database
- `session`: Supabase auth session
- `isLoading`: Loading state for auth operations
- `isOnboarded`: Whether user has completed onboarding
- `error`: Current authentication error

**Actions:**
- `signIn(email, password)`: Sign in with email/password
- `signUp(email, password, name)`: Create new account
- `signOut()`: Sign out current user
- `clearError()`: Clear current error
- `refreshUser()`: Refresh user profile from database

### Usage

```tsx
import { AuthProvider, useAuth } from '../contexts';

// Wrap your app with AuthProvider
function App() {
  return (
    <AuthProvider>
      <YourAppContent />
    </AuthProvider>
  );
}

// Use auth in components
function MyComponent() {
  const { user, isLoading, signIn, signOut } = useAuth();
  
  if (isLoading) {
    return <LoadingScreen />;
  }
  
  if (!user) {
    return <SignInScreen />;
  }
  
  return <MainApp />;
}
```

## Features

### Automatic Session Management
- Listens for auth state changes from Supabase
- Automatically refreshes tokens
- Handles session restoration on app restart

### User Profile Integration
- Fetches user profile from database after authentication
- Tracks onboarding completion status
- Provides user role information

### Error Handling
- Comprehensive error handling for auth operations
- User-friendly error messages
- Network error retry logic

### Validation
- Email format validation
- Password strength requirements
- Name validation for signup

### Security
- Secure token storage using AsyncStorage
- Automatic token refresh
- Proper session cleanup on signout

## Testing

The authentication system includes comprehensive tests:
- Unit tests for AuthContext
- Unit tests for AuthService
- Integration tests for auth flows
- Mock implementations for testing

Run tests with:
```bash
npm test -- --testPathPattern="Auth"
```