import React from 'react';
import { render, fireEvent, waitFor, screen } from '@testing-library/react-native';
import { Alert } from 'react-native';
import { ProfileEditScreen } from '../ProfileEditScreen';
import { useAuth } from '../../contexts/AuthContext';
import { userService } from '../../services/userService';
import { churchService } from '../../services/churchService';

// Mock dependencies
jest.mock('../../contexts/AuthContext');
jest.mock('../../services/userService');
jest.mock('../../services/churchService');
jest.mock('react-native-image-picker', () => ({
  launchImageLibrary: jest.fn(),
}));

const mockUseAuth = useAuth as jest.MockedFunction<typeof useAuth>;
const mockUserService = userService as jest.Mocked<typeof userService>;
const mockChurchService = churchService as jest.Mocked<typeof churchService>;

// Mock navigation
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
  key: 'ProfileEdit',
  name: 'ProfileEdit' as const,
  params: undefined,
};

// Mock user data
const mockUser = {
  id: 'user-1',
  email: 'john@example.com',
  name: 'John Doe',
  church_id: 'church-1',
  service: '9:00 AM',
  avatar_url: null,
  role: 'member' as const,
  created_at: '2023-01-01T00:00:00Z',
  updated_at: '2023-01-01T00:00:00Z',
};

// Mock churches data
const mockChurches = [
  {
    id: 'church-1',
    name: 'First Baptist Church',
    address: '123 Main St',
    website: 'https://firstbaptist.com',
    created_at: '2023-01-01T00:00:00Z',
  },
  {
    id: 'church-2',
    name: 'Grace Community Church',
    address: '456 Oak Ave',
    website: 'https://gracecommunity.com',
    created_at: '2023-01-01T00:00:00Z',
  },
];

describe('ProfileEditScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    
    mockUseAuth.mockReturnValue({
      user: mockUser,
      isLoading: false,
      isAuthenticated: true,
      isOnboarded: true,
      signIn: jest.fn(),
      signUp: jest.fn(),
      signOut: jest.fn(),
      refreshUser: jest.fn(),
      completeOnboarding: jest.fn(),
    });

    mockChurchService.getChurches.mockResolvedValue(mockChurches);
    mockUserService.updateUserProfile.mockResolvedValue(mockUser);
  });

  it('renders correctly with user data', async () => {
    render(
      <ProfileEditScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(screen.getByText('Edit Profile')).toBeTruthy();
      expect(screen.getByDisplayValue('John Doe')).toBeTruthy();
      expect(screen.getByDisplayValue('9:00 AM')).toBeTruthy();
    });
  });

  it('loads and displays churches', async () => {
    render(
      <ProfileEditScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(screen.getByText('First Baptist Church')).toBeTruthy();
      expect(screen.getByText('Grace Community Church')).toBeTruthy();
    });

    expect(mockChurchService.getChurches).toHaveBeenCalledTimes(1);
  });

  it('validates required fields', async () => {
    render(
      <ProfileEditScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(screen.getByText('Edit Profile')).toBeTruthy();
    });

    // Clear the name field
    const nameInput = screen.getByTestId('name-input');
    fireEvent.changeText(nameInput, '');

    // Try to save
    const saveButton = screen.getByText('Save');
    fireEvent.press(saveButton);

    await waitFor(() => {
      expect(screen.getByText('Name is required')).toBeTruthy();
    });

    expect(mockUserService.updateUserProfile).not.toHaveBeenCalled();
  });

  it('updates user profile successfully', async () => {
    const mockRefreshUser = jest.fn();
    mockUseAuth.mockReturnValue({
      user: mockUser,
      isLoading: false,
      isAuthenticated: true,
      isOnboarded: true,
      signIn: jest.fn(),
      signUp: jest.fn(),
      signOut: jest.fn(),
      refreshUser: mockRefreshUser,
      completeOnboarding: jest.fn(),
    });

    // Mock Alert.alert
    const alertSpy = jest.spyOn(Alert, 'alert');

    render(
      <ProfileEditScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(screen.getByText('Edit Profile')).toBeTruthy();
    });

    // Update name
    const nameInput = screen.getByTestId('name-input');
    fireEvent.changeText(nameInput, 'John Smith');

    // Update service
    const serviceInput = screen.getByTestId('service-input');
    fireEvent.changeText(serviceInput, '11:00 AM');

    // Save changes
    const saveButton = screen.getByText('Save');
    fireEvent.press(saveButton);

    await waitFor(() => {
      expect(mockUserService.updateUserProfile).toHaveBeenCalledWith('user-1', {
        name: 'John Smith',
        service: '11:00 AM',
        church_id: 'church-1',
      });
    });

    expect(mockRefreshUser).toHaveBeenCalledTimes(1);
    expect(alertSpy).toHaveBeenCalledWith(
      'Success',
      'Your profile has been updated successfully.',
      expect.any(Array)
    );
  });

  it('handles church selection', async () => {
    render(
      <ProfileEditScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(screen.getByText('Grace Community Church')).toBeTruthy();
    });

    // Select different church
    const graceChurch = screen.getByText('Grace Community Church');
    fireEvent.press(graceChurch);

    // Save changes
    const saveButton = screen.getByText('Save');
    fireEvent.press(saveButton);

    await waitFor(() => {
      expect(mockUserService.updateUserProfile).toHaveBeenCalledWith('user-1', {
        name: 'John Doe',
        service: '9:00 AM',
        church_id: 'church-2',
      });
    });
  });

  it('handles cancel button', () => {
    render(
      <ProfileEditScreen navigation={mockNavigation} route={mockRoute} />
    );

    const cancelButton = screen.getByText('Cancel');
    fireEvent.press(cancelButton);

    expect(mockNavigation.goBack).toHaveBeenCalledTimes(1);
  });

  it('handles service update error', async () => {
    const error = new Error('Update failed');
    mockUserService.updateUserProfile.mockRejectedValue(error);

    // Mock Alert.alert
    const alertSpy = jest.spyOn(Alert, 'alert');

    render(
      <ProfileEditScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(screen.getByText('Edit Profile')).toBeTruthy();
    });

    // Try to save
    const saveButton = screen.getByText('Save');
    fireEvent.press(saveButton);

    await waitFor(() => {
      expect(alertSpy).toHaveBeenCalledWith(
        'Error',
        'Update failed'
      );
    });
  });

  it('handles church loading error', async () => {
    const error = new Error('Failed to load churches');
    mockChurchService.getChurches.mockRejectedValue(error);

    // Mock Alert.alert
    const alertSpy = jest.spyOn(Alert, 'alert');

    render(
      <ProfileEditScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(alertSpy).toHaveBeenCalledWith(
        'Error',
        'Failed to load churches'
      );
    });
  });

  it('displays loading state while saving', async () => {
    // Make the update promise hang
    let resolveUpdate: (value: any) => void;
    const updatePromise = new Promise((resolve) => {
      resolveUpdate = resolve;
    });
    mockUserService.updateUserProfile.mockReturnValue(updatePromise);

    render(
      <ProfileEditScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(screen.getByText('Edit Profile')).toBeTruthy();
    });

    // Try to save
    const saveButton = screen.getByText('Save');
    fireEvent.press(saveButton);

    // Should show loading state
    await waitFor(() => {
      expect(screen.getByTestId('loading-indicator')).toBeTruthy();
    });

    // Resolve the promise
    resolveUpdate!(mockUser);

    await waitFor(() => {
      expect(screen.queryByTestId('loading-indicator')).toBeNull();
    });
  });

  it('clears field errors when user types', async () => {
    render(
      <ProfileEditScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(screen.getByText('Edit Profile')).toBeTruthy();
    });

    // Clear name to trigger error
    const nameInput = screen.getByTestId('name-input');
    fireEvent.changeText(nameInput, '');

    // Try to save to show error
    const saveButton = screen.getByText('Save');
    fireEvent.press(saveButton);

    await waitFor(() => {
      expect(screen.getByText('Name is required')).toBeTruthy();
    });

    // Type in name field - should clear error
    fireEvent.changeText(nameInput, 'John');

    await waitFor(() => {
      expect(screen.queryByText('Name is required')).toBeNull();
    });
  });
});