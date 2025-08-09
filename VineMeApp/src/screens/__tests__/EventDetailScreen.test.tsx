import React from 'react';
import { render, fireEvent, waitFor, screen } from '@testing-library/react-native';
import { Alert, Linking } from 'react-native';
import { EventDetailScreen } from '../EventDetailScreen';
import { useAuth } from '../../contexts/AuthContext';
import { eventService } from '../../services/eventService';
import { EventWithDetails } from '../../types';

// Mock dependencies
jest.mock('../../contexts/AuthContext');
jest.mock('../../services/eventService');
// Mock Alert and Linking
const mockAlert = jest.fn();
const mockLinking = jest.fn();
(Alert.alert as jest.Mock) = mockAlert;
(Linking.openURL as jest.Mock) = mockLinking;


const mockUseAuth = useAuth as jest.MockedFunction<typeof useAuth>;
const mockEventService = eventService as jest.Mocked<typeof eventService>;

// Mock navigation
const mockNavigation = {
  navigate: jest.fn(),
  goBack: jest.fn(),
  setOptions: jest.fn(),
};

const mockRoute = {
  params: {
    eventId: 'event-1',
  },
};

// Mock event data
const mockEvent: EventWithDetails = {
  id: 'event-1',
  title: 'Bible Study Session',
  description: 'Join us for an in-depth study of the Gospel of John.',
  church_id: 'church-1',
  date: '2024-02-15',
  time: '19:00',
  location: 'Main Sanctuary',
  image_url: 'https://example.com/event.jpg',
  whatsapp_link: 'https://chat.whatsapp.com/test',
  max_attendees: 50,
  created_by: 'user-1',
  created_at: '2024-01-01T00:00:00Z',
  creator: {
    id: 'user-1',
    name: 'John Doe',
    avatar_url: 'https://example.com/avatar.jpg',
  },
  attendee_count: 15,
};

const mockUser = {
  id: 'user-2',
  email: 'test@example.com',
  name: 'Test User',
  church_id: 'church-1',
  role: 'member' as const,
  created_at: '2024-01-01T00:00:00Z',
  updated_at: '2024-01-01T00:00:00Z',
};

describe('EventDetailScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseAuth.mockReturnValue({
      user: mockUser,
      isLoading: false,
      isAuthenticated: true,
      signIn: jest.fn(),
      signUp: jest.fn(),
      signOut: jest.fn(),
      updateProfile: jest.fn(),
    });
  });

  it('renders loading state initially', () => {
    mockEventService.getEventById.mockImplementation(() => new Promise(() => {}));

    render(
      <EventDetailScreen 
        navigation={mockNavigation as any} 
        route={mockRoute as any} 
      />
    );

    expect(screen.getByText('Loading event details...')).toBeTruthy();
  });

  it('renders event details correctly', async () => {
    mockEventService.getEventById.mockResolvedValue(mockEvent);

    render(
      <EventDetailScreen 
        navigation={mockNavigation as any} 
        route={mockRoute as any} 
      />
    );

    await waitFor(() => {
      expect(screen.getByText('Bible Study Session')).toBeTruthy();
    });

    expect(screen.getByText('Join us for an in-depth study of the Gospel of John.')).toBeTruthy();
    expect(screen.getByText('Thursday, February 15, 2024')).toBeTruthy();
    expect(screen.getByText('7:00 PM')).toBeTruthy();
    expect(screen.getByText('Main Sanctuary')).toBeTruthy();
    expect(screen.getByText('15 people attending')).toBeTruthy();
    expect(screen.getByText('Created by John Doe')).toBeTruthy();
  });

  it('shows RSVP buttons when user is not registered', async () => {
    mockEventService.getEventById.mockResolvedValue(mockEvent);

    render(
      <EventDetailScreen 
        navigation={mockNavigation as any} 
        route={mockRoute as any} 
      />
    );

    await waitFor(() => {
      expect(screen.getByText('Mark Interested')).toBeTruthy();
    });

    expect(screen.getByText("I'm Attending")).toBeTruthy();
  });

  it('shows different buttons when user is interested', async () => {
    const eventWithRegistration = {
      ...mockEvent,
      user_registration: {
        id: 'reg-1',
        event_id: 'event-1',
        user_id: 'user-2',
        status: 'interested' as const,
        registered_at: '2024-01-01T00:00:00Z',
      },
    };

    mockEventService.getEventById.mockResolvedValue(eventWithRegistration);

    render(
      <EventDetailScreen 
        navigation={mockNavigation as any} 
        route={mockRoute as any} 
      />
    );

    await waitFor(() => {
      expect(screen.getByText('You marked this event as interesting')).toBeTruthy();
    });

    expect(screen.getByText('Change to Attending')).toBeTruthy();
    expect(screen.getByText('Remove Interest')).toBeTruthy();
  });

  it('shows different buttons when user is attending', async () => {
    const eventWithRegistration = {
      ...mockEvent,
      user_registration: {
        id: 'reg-1',
        event_id: 'event-1',
        user_id: 'user-2',
        status: 'attending' as const,
        registered_at: '2024-01-01T00:00:00Z',
      },
    };

    mockEventService.getEventById.mockResolvedValue(eventWithRegistration);

    render(
      <EventDetailScreen 
        navigation={mockNavigation as any} 
        route={mockRoute as any} 
      />
    );

    await waitFor(() => {
      expect(screen.getByText('You are attending this event')).toBeTruthy();
    });

    expect(screen.getByText('Change to Interested')).toBeTruthy();
    expect(screen.getByText('Cancel Attendance')).toBeTruthy();
  });

  it('handles RSVP registration correctly', async () => {
    mockEventService.getEventById.mockResolvedValue(mockEvent);
    mockEventService.registerForEvent.mockResolvedValue({
      id: 'reg-1',
      event_id: 'event-1',
      user_id: 'user-2',
      status: 'interested',
      registered_at: '2024-01-01T00:00:00Z',
    });

    render(
      <EventDetailScreen 
        navigation={mockNavigation as any} 
        route={mockRoute as any} 
      />
    );

    await waitFor(() => {
      expect(screen.getByText('Mark Interested')).toBeTruthy();
    });

    fireEvent.press(screen.getByText('Mark Interested'));

    await waitFor(() => {
      expect(mockEventService.registerForEvent).toHaveBeenCalledWith({
        event_id: 'event-1',
        user_id: 'user-2',
        status: 'interested',
      });
    });

    expect(mockAlert).toHaveBeenCalledWith(
      'Success',
      'You have been marked as interested for this event.'
    );
  });

  it('handles RSVP unregistration correctly', async () => {
    const eventWithRegistration = {
      ...mockEvent,
      user_registration: {
        id: 'reg-1',
        event_id: 'event-1',
        user_id: 'user-2',
        status: 'interested' as const,
        registered_at: '2024-01-01T00:00:00Z',
      },
    };

    mockEventService.getEventById.mockResolvedValue(eventWithRegistration);
    mockEventService.unregisterFromEvent.mockResolvedValue();

    render(
      <EventDetailScreen 
        navigation={mockNavigation as any} 
        route={mockRoute as any} 
      />
    );

    await waitFor(() => {
      expect(screen.getByText('Remove Interest')).toBeTruthy();
    });

    fireEvent.press(screen.getByText('Remove Interest'));

    await waitFor(() => {
      expect(mockEventService.unregisterFromEvent).toHaveBeenCalledWith('event-1', 'user-2');
    });

    expect(mockAlert).toHaveBeenCalledWith(
      'Success',
      'You have been unregistered from this event.'
    );
  });

  it('shows WhatsApp button when link is available', async () => {
    mockEventService.getEventById.mockResolvedValue(mockEvent);

    render(
      <EventDetailScreen 
        navigation={mockNavigation as any} 
        route={mockRoute as any} 
      />
    );

    await waitFor(() => {
      expect(screen.getByText('Join WhatsApp Group')).toBeTruthy();
    });
  });

  it('handles WhatsApp link press correctly', async () => {
    mockEventService.getEventById.mockResolvedValue(mockEvent);
    mockLinking.mockResolvedValue(true);

    render(
      <EventDetailScreen 
        navigation={mockNavigation as any} 
        route={mockRoute as any} 
      />
    );

    await waitFor(() => {
      expect(screen.getByText('Join WhatsApp Group')).toBeTruthy();
    });

    fireEvent.press(screen.getByText('Join WhatsApp Group'));

    expect(mockAlert).toHaveBeenCalledWith(
      'Join WhatsApp Group',
      'This will open WhatsApp to join the event group chat.',
      expect.arrayContaining([
        expect.objectContaining({ text: 'Cancel' }),
        expect.objectContaining({ text: 'Open WhatsApp' }),
      ])
    );

    // Simulate pressing "Open WhatsApp"
    const alertCall = mockAlert.mock.calls[0];
    const openWhatsAppButton = alertCall[2]?.find((button: any) => button.text === 'Open WhatsApp');
    openWhatsAppButton?.onPress();

    expect(mockLinking).toHaveBeenCalledWith('https://chat.whatsapp.com/test');
  });

  it('handles WhatsApp link error correctly', async () => {
    mockEventService.getEventById.mockResolvedValue(mockEvent);
    mockLinking.mockRejectedValue(new Error('WhatsApp not installed'));

    render(
      <EventDetailScreen 
        navigation={mockNavigation as any} 
        route={mockRoute as any} 
      />
    );

    await waitFor(() => {
      expect(screen.getByText('Join WhatsApp Group')).toBeTruthy();
    });

    fireEvent.press(screen.getByText('Join WhatsApp Group'));

    // Simulate pressing "Open WhatsApp"
    const alertCall = mockAlert.mock.calls[0];
    const openWhatsAppButton = alertCall[2]?.find((button: any) => button.text === 'Open WhatsApp');
    openWhatsAppButton?.onPress();

    await waitFor(() => {
      expect(mockAlert).toHaveBeenCalledWith(
        'Error',
        'Could not open WhatsApp. Please check if WhatsApp is installed.'
      );
    });
  });

  it('handles event not found', async () => {
    mockEventService.getEventById.mockResolvedValue(null);

    render(
      <EventDetailScreen 
        navigation={mockNavigation as any} 
        route={mockRoute as any} 
      />
    );

    await waitFor(() => {
      expect(screen.getByText('Event not found')).toBeTruthy();
    });

    expect(mockAlert).toHaveBeenCalledWith('Error', 'Event not found');
    expect(mockNavigation.goBack).toHaveBeenCalled();
  });

  it('handles loading error', async () => {
    mockEventService.getEventById.mockRejectedValue(new Error('Network error'));

    render(
      <EventDetailScreen 
        navigation={mockNavigation as any} 
        route={mockRoute as any} 
      />
    );

    await waitFor(() => {
      expect(mockAlert).toHaveBeenCalledWith(
        'Error',
        'Failed to load event details. Please try again.'
      );
    });
  });

  it('handles RSVP error', async () => {
    mockEventService.getEventById.mockResolvedValue(mockEvent);
    mockEventService.registerForEvent.mockRejectedValue(new Error('Network error'));

    render(
      <EventDetailScreen 
        navigation={mockNavigation as any} 
        route={mockRoute as any} 
      />
    );

    await waitFor(() => {
      expect(screen.getByText('Mark Interested')).toBeTruthy();
    });

    fireEvent.press(screen.getByText('Mark Interested'));

    await waitFor(() => {
      expect(mockAlert).toHaveBeenCalledWith(
        'Error',
        'Failed to update your registration. Please try again.'
      );
    });
  });

  it('does not show WhatsApp button when link is not available', async () => {
    const eventWithoutWhatsApp = {
      ...mockEvent,
      whatsapp_link: undefined,
    };

    mockEventService.getEventById.mockResolvedValue(eventWithoutWhatsApp);

    render(
      <EventDetailScreen 
        navigation={mockNavigation as any} 
        route={mockRoute as any} 
      />
    );

    await waitFor(() => {
      expect(screen.getByText('Bible Study Session')).toBeTruthy();
    });

    expect(screen.queryByText('Join WhatsApp Group')).toBeNull();
  });

  it('shows placeholder when no image is available', async () => {
    const eventWithoutImage = {
      ...mockEvent,
      image_url: undefined,
    };

    mockEventService.getEventById.mockResolvedValue(eventWithoutImage);

    render(
      <EventDetailScreen 
        navigation={mockNavigation as any} 
        route={mockRoute as any} 
      />
    );

    await waitFor(() => {
      expect(screen.getByText('Bible Study Session')).toBeTruthy();
    });

    // Check that the placeholder emoji is present (there might be multiple instances)
    expect(screen.getAllByText('📅').length).toBeGreaterThan(0);
  });
});