import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import { WelcomeScreen } from '../WelcomeScreen';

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
  key: 'Welcome',
  name: 'Welcome' as const,
  params: undefined,
};

describe('WelcomeScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders welcome content correctly', () => {
    const { getByText } = render(
      <WelcomeScreen navigation={mockNavigation} route={mockRoute} />
    );

    expect(getByText('Welcome to VineMe')).toBeTruthy();
    expect(getByText('Connect with your church community through Bible study groups and events')).toBeTruthy();
    expect(getByText('Join Bible study groups')).toBeTruthy();
    expect(getByText('Discover church events')).toBeTruthy();
    expect(getByText('Connect with members')).toBeTruthy();
    expect(getByText('Get Started')).toBeTruthy();
  });

  it('navigates to ChurchSelection when Get Started is pressed', () => {
    const { getByText } = render(
      <WelcomeScreen navigation={mockNavigation} route={mockRoute} />
    );

    const getStartedButton = getByText('Get Started');
    fireEvent.press(getStartedButton);

    expect(mockNavigate).toHaveBeenCalledWith('ChurchSelection');
  });

  it('displays app logo placeholder', () => {
    const { getByText } = render(
      <WelcomeScreen navigation={mockNavigation} route={mockRoute} />
    );

    expect(getByText('🍇')).toBeTruthy();
  });
});