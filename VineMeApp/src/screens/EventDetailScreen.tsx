import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Image,
  Linking,
  Dimensions,
} from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import { eventService } from '../services/eventService';
import { EventWithDetails } from '../types';
import { EventsStackScreenProps } from '../navigation/types';

const { width } = Dimensions.get('window');

type Props = EventsStackScreenProps<'EventDetail'>;

export const EventDetailScreen: React.FC<Props> = ({ route, navigation }) => {
  const { eventId } = route.params;
  const { user } = useAuth();
  const [event, setEvent] = useState<EventWithDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [rsvpLoading, setRsvpLoading] = useState(false);

  useEffect(() => {
    loadEventDetails();
  }, [eventId]);

  const loadEventDetails = async () => {
    try {
      setLoading(true);
      const eventData = await eventService.getEventById(eventId);
      if (eventData) {
        setEvent(eventData);
      } else {
        Alert.alert('Error', 'Event not found');
        navigation.goBack();
      }
    } catch (error) {
      console.error('Error loading event details:', error);
      Alert.alert('Error', 'Failed to load event details. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleRSVP = async (status: 'interested' | 'attending' | 'not_attending') => {
    if (!user || !event) return;

    try {
      setRsvpLoading(true);
      
      if (status === 'not_attending' && event.user_registration) {
        // Unregister from event
        await eventService.unregisterFromEvent(event.id, user.id);
        
        // Update local state
        setEvent(prev => prev ? {
          ...prev,
          user_registration: undefined,
          attendee_count: Math.max(0, prev.attendee_count - 1)
        } : null);
        
        Alert.alert('Success', 'You have been unregistered from this event.');
      } else {
        // Register or update registration
        const registration = await eventService.registerForEvent({
          event_id: event.id,
          user_id: user.id,
          status,
        });

        // Update local state
        setEvent(prev => prev ? {
          ...prev,
          user_registration: registration,
          attendee_count: prev.user_registration ? prev.attendee_count : prev.attendee_count + 1
        } : null);

        const statusText = status === 'interested' ? 'marked as interested' : 'registered as attending';
        Alert.alert('Success', `You have been ${statusText} for this event.`);
      }
    } catch (error) {
      console.error('Error updating RSVP:', error);
      Alert.alert('Error', 'Failed to update your registration. Please try again.');
    } finally {
      setRsvpLoading(false);
    }
  };

  const handleWhatsAppPress = () => {
    if (!event?.whatsapp_link) return;

    Alert.alert(
      'Join WhatsApp Group',
      'This will open WhatsApp to join the event group chat.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Open WhatsApp',
          onPress: () => {
            Linking.openURL(event.whatsapp_link!).catch(() => {
              Alert.alert('Error', 'Could not open WhatsApp. Please check if WhatsApp is installed.');
            });
          },
        },
      ]
    );
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const formatTime = (timeString: string) => {
    const [hours, minutes] = timeString.split(':');
    const hour = parseInt(hours, 10);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour % 12 || 12;
    return `${displayHour}:${minutes} ${ampm}`;
  };

  const getRSVPButtonConfig = () => {
    if (!event?.user_registration) {
      return [
        { 
          label: 'Mark Interested', 
          status: 'interested' as const, 
          style: styles.interestedButton,
          textStyle: styles.interestedButtonText
        },
        { 
          label: 'I\'m Attending', 
          status: 'attending' as const, 
          style: styles.attendingButton,
          textStyle: styles.attendingButtonText
        },
      ];
    }

    const currentStatus = event.user_registration.status;
    
    if (currentStatus === 'interested') {
      return [
        { 
          label: 'Change to Attending', 
          status: 'attending' as const, 
          style: styles.attendingButton,
          textStyle: styles.attendingButtonText
        },
        { 
          label: 'Remove Interest', 
          status: 'not_attending' as const, 
          style: styles.removeButton,
          textStyle: styles.removeButtonText
        },
      ];
    }

    if (currentStatus === 'attending') {
      return [
        { 
          label: 'Change to Interested', 
          status: 'interested' as const, 
          style: styles.interestedButton,
          textStyle: styles.interestedButtonText
        },
        { 
          label: 'Cancel Attendance', 
          status: 'not_attending' as const, 
          style: styles.removeButton,
          textStyle: styles.removeButtonText
        },
      ];
    }

    return [];
  };

  const getCurrentStatusText = () => {
    if (!event?.user_registration) return null;
    
    switch (event.user_registration.status) {
      case 'interested':
        return 'You marked this event as interesting';
      case 'attending':
        return 'You are attending this event';
      default:
        return null;
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#6366f1" />
        <Text style={styles.loadingText}>Loading event details...</Text>
      </View>
    );
  }

  if (!event) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>Event not found</Text>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Text style={styles.backButtonText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const rsvpButtons = getRSVPButtonConfig();
  const currentStatusText = getCurrentStatusText();

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Event Image */}
      {event.image_url ? (
        <Image source={{ uri: event.image_url }} style={styles.eventImage} />
      ) : (
        <View style={styles.eventImagePlaceholder}>
          <Text style={styles.eventImagePlaceholderText}>📅</Text>
        </View>
      )}

      <View style={styles.content}>
        {/* Event Title */}
        <Text style={styles.eventTitle}>{event.title}</Text>

        {/* Current Status */}
        {currentStatusText && (
          <View style={styles.statusContainer}>
            <Text style={styles.statusText}>{currentStatusText}</Text>
          </View>
        )}

        {/* Event Details */}
        <View style={styles.detailsContainer}>
          <View style={styles.detailRow}>
            <Text style={styles.detailIcon}>📅</Text>
            <Text style={styles.detailText}>{formatDate(event.date)}</Text>
          </View>
          
          <View style={styles.detailRow}>
            <Text style={styles.detailIcon}>🕐</Text>
            <Text style={styles.detailText}>{formatTime(event.time)}</Text>
          </View>
          
          <View style={styles.detailRow}>
            <Text style={styles.detailIcon}>📍</Text>
            <Text style={styles.detailText}>{event.location}</Text>
          </View>
          
          <View style={styles.detailRow}>
            <Text style={styles.detailIcon}>👥</Text>
            <Text style={styles.detailText}>
              {event.attendee_count} {event.attendee_count === 1 ? 'person' : 'people'} attending
            </Text>
          </View>
          
          <View style={styles.detailRow}>
            <Text style={styles.detailIcon}>👤</Text>
            <Text style={styles.detailText}>Created by {event.creator.name}</Text>
          </View>
        </View>

        {/* Event Description */}
        <View style={styles.descriptionContainer}>
          <Text style={styles.sectionTitle}>About this event</Text>
          <Text style={styles.description}>{event.description}</Text>
        </View>

        {/* RSVP Buttons */}
        <View style={styles.rsvpContainer}>
          <Text style={styles.sectionTitle}>Your Response</Text>
          {rsvpButtons.map((button, index) => (
            <TouchableOpacity
              key={index}
              style={[styles.rsvpButton, button.style]}
              onPress={() => handleRSVP(button.status)}
              disabled={rsvpLoading}
            >
              {rsvpLoading ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Text style={[styles.rsvpButtonText, button.textStyle]}>
                  {button.label}
                </Text>
              )}
            </TouchableOpacity>
          ))}
        </View>

        {/* WhatsApp Link */}
        {event.whatsapp_link && (
          <View style={styles.whatsappContainer}>
            <Text style={styles.sectionTitle}>Join the Conversation</Text>
            <TouchableOpacity style={styles.whatsappButton} onPress={handleWhatsAppPress}>
              <Text style={styles.whatsappIcon}>💬</Text>
              <Text style={styles.whatsappButtonText}>Join WhatsApp Group</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
  },
  loadingText: {
    fontSize: 16,
    color: '#64748b',
    marginTop: 12,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    paddingHorizontal: 32,
  },
  errorText: {
    fontSize: 18,
    color: '#ef4444',
    marginBottom: 24,
    textAlign: 'center',
  },
  backButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    backgroundColor: '#6366f1',
    borderRadius: 8,
  },
  backButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
  },
  eventImage: {
    width: width,
    height: 240,
    resizeMode: 'cover',
  },
  eventImagePlaceholder: {
    width: width,
    height: 240,
    backgroundColor: '#f1f5f9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  eventImagePlaceholderText: {
    fontSize: 64,
  },
  content: {
    padding: 20,
  },
  eventTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: 16,
    lineHeight: 36,
  },
  statusContainer: {
    backgroundColor: '#dcfce7',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    marginBottom: 20,
    alignSelf: 'flex-start',
  },
  statusText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#166534',
  },
  detailsContainer: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  detailIcon: {
    fontSize: 20,
    marginRight: 12,
    width: 24,
  },
  detailText: {
    fontSize: 16,
    color: '#475569',
    flex: 1,
  },
  descriptionContainer: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 12,
  },
  description: {
    fontSize: 16,
    color: '#475569',
    lineHeight: 24,
  },
  rsvpContainer: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  rsvpButton: {
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 8,
    marginBottom: 12,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
  },
  rsvpButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  interestedButton: {
    backgroundColor: '#fbbf24',
  },
  interestedButtonText: {
    color: '#ffffff',
  },
  attendingButton: {
    backgroundColor: '#10b981',
  },
  attendingButtonText: {
    color: '#ffffff',
  },
  removeButton: {
    backgroundColor: '#ef4444',
  },
  removeButtonText: {
    color: '#ffffff',
  },
  whatsappContainer: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  whatsappButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#25d366',
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 8,
  },
  whatsappIcon: {
    fontSize: 20,
    marginRight: 8,
  },
  whatsappButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
  },
});