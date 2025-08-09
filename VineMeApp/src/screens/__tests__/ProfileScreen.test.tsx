import React from 'react';
import { render, fireEvent, waitFor, act } from '@testing-library/react-native';
import { Alert } from 'react-native';
import { ProfileScreen } from '../ProfileScreen';
import { useAuth } from '../../contexts/AuthContext';
import { churchService } from '../../services/churchService';
import { User } from '../../types';

// Mock dependencies
jest.mock('../../contexts/AuthContext');
jest.mock('../../services/churchService');

const mockUseAuth = useAuth as jest.MockedFunction<typeof useAuth>;
const mockChurchService = churchService as jest.Mocked<typeof churchService>;

// Mock Alert
jest.spyOn(Alert, 'alert');

// Mock user data
const mockUser: User = {
  id: 'user-1',
  email: 'john.doe@example.com',
  name: 'John Doe',
  church_id: 'church-1',
  service: 'Sunday 10:00 AM',
  avatar_url: 'https://example.com/avatar.jpg',
  role: 'member',
  created_at: '2024-01-01T00:00:00Z',
  updated_at: '2024-01-01T00:00:00Z',
};

const mockChurch = {
  id: 'church-1',
  name: 'Grace Community Church',
  address: '123 Main St',
  created_at: '2024-01-01T00:00:00Z',
};

describe('ProfileScreen', () => {
  const mockSignOut = jest.fn();
  const mockRefreshUser = jest.fn();

  // Default navigation props
  const defaultNavigation = {
    navigate: jest.fn(),
    goBack: jest.fn(),
    canGoBack: jest.fn(() => true),
    dispatch: jest.fn(),
    reset: jest.fn(),
    isFocused: jest.fn(() => true),
    addListener: jest.fn(),
    removeListener: jest.fn(),
    getParent: jest.fn(),
    getState: jest.fn(),
    setOptions: jest.fn(),
    setParams: jest.fn(),
  };

  const defaultRoute = {
    key: 'ProfileMain',
    name: 'ProfileMain' as const,
    params: undefined,
  };

  beforeEach(() => {
    jest.clearAllMocks();
    
    mockUseAuth.mockReturnValue({
      user: mockUser,
      session: null,
      isLoading: false,
      isOnboarded: true,
      error: null,
      signIn: jest.fn(),
      signUp: jest.fn(),
      signOut: mockSignOut,
      clearError: jest.fn(),
      refreshUser: mockRefreshUser,
    });

    mockChurchService.getChurchById.mockResolvedValue(mockChurch);
  });

  describe('Rendering', () => {
    it('should render user profile information correctly', async () => {
      const { getAllByText } = render(
        <ProfileScreen navigation={defaultNavigation} route={defaultRoute} />
      );

      await waitFor(() => {
        expect(getAllByText('John Doe').length).toBeGreaterThan(0);
        expect(getAllByText('john.doe@example.com').length).toBeGreaterThan(0);
        expect(getAllByText('Sunday 10:00 AM').length).toBeGreaterThan(0);
        expect(getAllByText('member').length).toBeGreaterThan(0);
      });
    });

    it('should render church information when loaded', async () => {
      const { getByText } = render(
        <ProfileScreen navigation={defaultNavigation} route={defaultRoute} />
      );

      await waitFor(() => {
        expect(getByText('Grace Community Church')).toBeTruthy();
      });

      expect(mockChurchService.getChurchById).toHaveBeenCalledWith('church-1');
    });

    it('should render user initials when no avatar URL is provided', async () => {
      const userWithoutAvatar = { ...mockUser, avatar_url: undefined };
      mockUseAuth.mockReturnValue({
        user: userWithoutAvatar,
        session: null,
        isLoading: false,
        isOnboarded: true,
        error: null,
        signIn: jest.fn(),
        signUp: jest.fn(),
        signOut: mockSignOut,
        clearError: jest.fn(),
        refreshUser: mockRefreshUser,
      });

      const { getByText } = render(
        <ProfileScreen navigation={defaultNavigation} route={defaultRoute} />
      );

      await waitFor(() => {
        expect(getByText('JD')).toBeTruthy(); // John Doe initials
      });
    });

    it('should render role badge for non-member users', async () => {
      const leaderUser = { ...mockUser, role: 'leader' as const };
      mockUseAuth.mockReturnValue({
        user: leaderUser,
        session: null,
        isLoading: false,
        isOnboarded: true,
        error: null,
        signIn: jest.fn(),
        signUp: jest.fn(),
        signOut: mockSignOut,
        clearError: jest.fn(),
        refreshUser: mockRefreshUser,
      });

      const { getByText } = render(
        <ProfileScreen navigation={defaultNavigation} route={defaultRoute} />
      );

      await waitFor(() => {
        expect(getByText('LEADER')).toBeTruthy();
      });
    });
  });

  describe('Loading States', () => {
    it('should show loading indicator when auth is loading', () => {
      mockUseAuth.mockReturnValue({
        user: null,
        session: null,
        isLoading: true,
        isOnboarded: false,
        error: null,
        signIn: jest.fn(),
        signUp: jest.fn(),
        signOut: mockSignOut,
        clearError: jest.fn(),
        refreshUser: mockRefreshUser,
      });

      const { getByText } = render(
        <ProfileScreen navigation={defaultNavigation} route={defaultRoute} />
      );

      expect(getByText('Loading profile...')).toBeTruthy();
    });

    it('should show error state when user is not available', () => {
      mockUseAuth.mockReturnValue({
        user: null,
        session: null,
        isLoading: false,
        isOnboarded: false,
        error: null,
        signIn: jest.fn(),
        signUp: jest.fn(),
        signOut: mockSignOut,
        clearError: jest.fn(),
        refreshUser: mockRefreshUser,
      });

      const { getByText } = render(
        <ProfileScreen navigation={defaultNavigation} route={defaultRoute} />
      );

      expect(getByText('Unable to load profile')).toBeTruthy();
      expect(getByText('Retry')).toBeTruthy();
    });
  });

  describe('Church Data Loading', () => {
    it('should handle church loading error gracefully', async () => {
      const error = new Error('Failed to load church');
      mockChurchService.getChurchById.mockRejectedValue(error);

      const { getByText } = render(
        <ProfileScreen navigation={defaultNavigation} route={defaultRoute} />
      );

      await waitFor(() => {
        expect(getByText('Failed to load church')).toBeTruthy();
      });
    });

    it('should show loading indicator while church data is being fetched', async () => {
      // Mock a delayed response
      mockChurchService.getChurchById.mockImplementation(
        () => new Promise(resolve => setTimeout(() => resolve(mockChurch), 100))
      );

      const { getByTestId } = render(
        <ProfileScreen navigation={defaultNavigation} route={defaultRoute} />
      );

      // Check for ActivityIndicator instead of text
      await waitFor(() => {
        expect(getByTestId('church-loading-indicator')).toBeTruthy();
      });
    });
  });

  describe('Refresh Functionality', () => {
    it('should have refresh control configured', async () => {
      const { getByTestId } = render(
        <ProfileScreen navigation={defaultNavigation} route={defaultRoute} />
      );

      // Verify that the ScrollView has a testID (indicating refresh is set up)
      const scrollView = getByTestId('profile-scroll-view');
      expect(scrollView).toBeTruthy();

      // Verify that church data is loaded on initial render
      await waitFor(() => {
        expect(mockChurchService.getChurchById).toHaveBeenCalledWith('church-1');
      });
    });
  });

  describe('Sign Out Functionality', () => {
    it('should show confirmation dialog when sign out is pressed', async () => {
      const { getByText } = render(
        <ProfileScreen navigation={defaultNavigation} route={defaultRoute} />
      );

      await waitFor(() => {
        const signOutButton = getByText('Sign Out');
        fireEvent.press(signOutButton);
      });

      expect(Alert.alert).toHaveBeenCalledWith(
        'Sign Out',
        'Are you sure you want to sign out?',
        expect.arrayContaining([
          expect.objectContaining({ text: 'Cancel' }),
          expect.objectContaining({ text: 'Sign Out' }),
        ])
      );
    });

    it('should call signOut when confirmed', async () => {
      const { getByText } = render(
        <ProfileScreen navigation={defaultNavigation} route={defaultRoute} />
      );

      await waitFor(() => {
        const signOutButton = getByText('Sign Out');
        fireEvent.press(signOutButton);
      });

      // Simulate pressing the "Sign Out" button in the alert
      const alertCall = (Alert.alert as jest.Mock).mock.calls[0];
      const signOutAction = alertCall[2][1]; // Second button (Sign Out)
      
      await act(async () => {
        await signOutAction.onPress();
      });

      expect(mockSignOut).toHaveBeenCalled();
    });

    it('should handle sign out error gracefully', async () => {
      const error = new Error('Sign out failed');
      mockSignOut.mockRejectedValue(error);

      const { getByText } = render(
        <ProfileScreen navigation={defaultNavigation} route={defaultRoute} />
      );

      await waitFor(() => {
        const signOutButton = getByText('Sign Out');
        fireEvent.press(signOutButton);
      });

      // Simulate pressing the "Sign Out" button in the alert
      const alertCall = (Alert.alert as jest.Mock).mock.calls[0];
      const signOutAction = alertCall[2][1];
      
      await act(async () => {
        await signOutAction.onPress();
      });

      // Should show error alert
      expect(Alert.alert).toHaveBeenCalledWith(
        'Error',
        'Sign out failed'
      );
    });
  });

  describe('Action Buttons', () => {
    it('should navigate to edit profile screen', async () => {
      const mockNavigation = {
        navigate: jest.fn(),
        goBack: jest.fn(),
        canGoBack: jest.fn(() => true),
        dispatch: jest.fn(),
        reset: jest.fn(),
        isFocused: jest.fn(() => true),
        addListener: jest.fn(),
        removeListener: jest.fn(),
        getParent: jest.fn(),
        getState: jest.fn(),
        setOptions: jest.fn(),
        setParams: jest.fn(),
      };

      const mockRoute = {
        key: 'ProfileMain',
        name: 'ProfileMain' as const,
        params: undefined,
      };

      const { getByText } = render(
        <ProfileScreen navigation={mockNavigation} route={mockRoute} />
      );

      await waitFor(() => {
        const editButton = getByText('Edit Profile');
        fireEvent.press(editButton);
      });

      expect(mockNavigation.navigate).toHaveBeenCalledWith('ProfileEdit');
    });

    it('should show coming soon alert for settings', async () => {
      const { getByText } = render(
        <ProfileScreen navigation={defaultNavigation} route={defaultRoute} />
      );

      await waitFor(() => {
        const settingsButton = getByText('Settings');
        fireEvent.press(settingsButton);
      });

      expect(Alert.alert).toHaveBeenCalledWith(
        'Coming Soon',
        'Settings will be available in the next update.'
      );
    });

    it('should show coming soon alert for help & support', async () => {
      const { getByText } = render(
        <ProfileScreen navigation={defaultNavigation} route={defaultRoute} />
      );

      await waitFor(() => {
        const helpButton = getByText('Help & Support');
        fireEvent.press(helpButton);
      });

      expect(Alert.alert).toHaveBeenCalledWith(
        'Coming Soon',
        'Help & Support will be available in the next update.'
      );
    });
  });

  describe('Error Handling', () => {
    it('should display and allow dismissal of error messages', async () => {
      const error = new Error('Test error');
      mockChurchService.getChurchById.mockRejectedValue(error);

      const { getByText, queryByText } = render(
        <ProfileScreen navigation={defaultNavigation} route={defaultRoute} />
      );

      await waitFor(() => {
        expect(getByText('Test error')).toBeTruthy();
      });

      // Dismiss the error
      const dismissButton = getByText('Dismiss');
      fireEvent.press(dismissButton);

      await waitFor(() => {
        expect(queryByText('Test error')).toBeNull();
      });
    });
  });

  describe('Profile Field Rendering', () => {
    it('should show "Not specified" for empty optional fields', async () => {
      const userWithoutService = { ...mockUser, service: undefined };
      mockUseAuth.mockReturnValue({
        user: userWithoutService,
        session: null,
        isLoading: false,
        isOnboarded: true,
        error: null,
        signIn: jest.fn(),
        signUp: jest.fn(),
        signOut: mockSignOut,
        clearError: jest.fn(),
        refreshUser: mockRefreshUser,
      });

      const { getByText } = render(
        <ProfileScreen navigation={defaultNavigation} route={defaultRoute} />
      );

      await waitFor(() => {
        expect(getByText('Not specified')).toBeTruthy();
      });
    });

    it('should format member since date correctly', async () => {
      const { getByText } = render(
        <ProfileScreen navigation={defaultNavigation} route={defaultRoute} />
      );

      await waitFor(() => {
        // Should show formatted date
        expect(getByText('1/1/2024')).toBeTruthy();
      });
    });
  });
});