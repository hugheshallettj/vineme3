import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { ChurchSelectionScreen } from '../ChurchSelectionScreen';
import { churchService } from '../../services/churchService';

// Mock the church service
jest.mock('../../services/churchService', () => ({
  churchService: {
    getChurches: jest.fn(),
  },
}));

// Mock navigation
const mockNavigate = jest.fn();
const mockNavigation = {
  navigate: mockNavigate,
  goBack: jest.fn(),
  canGoBack: jest.fn(() => false),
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
  key: 'ChurchSelection',
  name: 'ChurchSelection' as const,
  params: undefined,
};

const mockChurches = [
  {
    id: '1',
    name: 'First Baptist Church',
    city: 'Austin',
    state: 'TX',
    address: '123 Main St',
    created_at: '2023-01-01T00:00:00Z',
  },
  {
    id: '2',
    name: 'Grace Community Church',
    city: 'Austin',
    state: 'TX',
    created_at: '2023-01-01T00:00:00Z',
  },
];

describe('ChurchSelectionScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (churchService.getChurches as jest.Mock).mockResolvedValue(mockChurches);
  });

  it('renders church selection content correctly', async () => {
    const { getByText, getByPlaceholderText } = render(
      <ChurchSelectionScreen navigation={mockNavigation} route={mockRoute} />
    );

    expect(getByText('Select Your Church')).toBeTruthy();
    expect(getByText('Choose the church you attend to connect with your community')).toBeTruthy();
    expect(getByPlaceholderText('Search churches...')).toBeTruthy();

    // Wait for churches to load
    await waitFor(() => {
      expect(getByText('First Baptist Church')).toBeTruthy();
      expect(getByText('Grace Community Church')).toBeTruthy();
    });
  });

  it('loads churches on mount', async () => {
    render(
      <ChurchSelectionScreen navigation={mockNavigation} route={mockRoute} />
    );

    await waitFor(() => {
      expect(churchService.getChurches).toHaveBeenCalled();
    });
  });

  it('allows church selection and navigation', async () => {
    const { getByText } = render(
      <ChurchSelectionScreen navigation={mockNavigation} route={mockRoute} />
    );

    // Wait for churches to load
    await waitFor(() => {
      expect(getByText('First Baptist Church')).toBeTruthy();
    });

    // Select a church
    const churchItem = getByText('First Baptist Church');
    fireEvent.press(churchItem);

    // Press continue button
    const continueButton = getByText('Continue');
    fireEvent.press(continueButton);

    expect(mockNavigate).toHaveBeenCalledWith('InterestsSelection', {
      onboardingData: {
        selectedChurch: mockChurches[0],
      },
    });
  });

  it('shows continue button', async () => {
    const { getByText } = render(
      <ChurchSelectionScreen navigation={mockNavigation} route={mockRoute} />
    );

    // Wait for churches to load
    await waitFor(() => {
      expect(getByText('First Baptist Church')).toBeTruthy();
    });

    const continueButton = getByText('Continue');
    expect(continueButton).toBeTruthy();
  });

  it('filters churches based on search query', async () => {
    const { getByPlaceholderText, getByText, queryByText } = render(
      <ChurchSelectionScreen navigation={mockNavigation} route={mockRoute} />
    );

    // Wait for churches to load
    await waitFor(() => {
      expect(getByText('First Baptist Church')).toBeTruthy();
      expect(getByText('Grace Community Church')).toBeTruthy();
    });

    // Search for "Baptist"
    const searchInput = getByPlaceholderText('Search churches...');
    fireEvent.changeText(searchInput, 'Baptist');

    // Should show only Baptist church
    expect(getByText('First Baptist Church')).toBeTruthy();
    expect(queryByText('Grace Community Church')).toBeNull();
  });
});