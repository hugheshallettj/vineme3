import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  RefreshControl,
  Alert,
  ActivityIndicator,
  Image,
  Dimensions,
} from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import { eventService } from '../services/eventService';
import { EventWithDetails } from '../types';
import { EventsStackScreenProps } from '../navigation/types';

const { width } = Dimensions.get('window');
const CARD_WIDTH = (width - 48) / 2; // 2 columns with padding

interface EventCardProps {
  event: EventWithDetails;
  onPress: (event: EventWithDetails) => void;
}

const EventCard: React.FC<EventCardProps> = ({ event, onPress }) => {
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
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

  const getRegistrationStatusText = () => {
    if (event.user_registration) {
      switch (event.user_registration.status) {
        case 'attending':
          return 'Attending';
        case 'interested':
          return 'Interested';
        default:
          return 'Register';
      }
    }
    return 'Register';
  };

  const getRegistrationStatusStyle = () => {
    if (event.user_registration) {
      switch (event.user_registration.status) {
        case 'attending':
          return styles.attendingStatus;
        case 'interested':
          return styles.interestedStatus;
        default:
          return styles.availableStatus;
      }
    }
    return styles.availableStatus;
  };

  return (
    <TouchableOpacity style={styles.eventCard} onPress={() => onPress(event)}>
      {event.image_url ? (
        <Image source={{ uri: event.image_url }} style={styles.eventImage} />
      ) : (
        <View style={styles.eventImagePlaceholder}>
          <Text style={styles.eventImagePlaceholderText}>📅</Text>
        </View>
      )}
      
      <View style={styles.eventContent}>
        <View style={styles.eventHeader}>
          <Text style={styles.eventTitle} numberOfLines={2}>
            {event.title}
          </Text>
          <View style={[styles.registrationStatus, getRegistrationStatusStyle()]}>
            <Text style={styles.registrationStatusText}>
              {getRegistrationStatusText()}
            </Text>
          </View>
        </View>
        
        <Text style={styles.eventDescription} numberOfLines={2}>
          {event.description}
        </Text>
        
        <View style={styles.eventDetails}>
          <Text style={styles.eventDate}>
            {formatDate(event.date)}
          </Text>
          <Text style={styles.eventTime}>
            {formatTime(event.time)}
          </Text>
        </View>
        
        <Text style={styles.eventLocation} numberOfLines={1}>
          📍 {event.location}
        </Text>
        
        <View style={styles.eventFooter}>
          <Text style={styles.attendeeCount}>
            {event.attendee_count} attending
          </Text>
          <Text style={styles.creatorName}>
            by {event.creator.name}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
};

const DATE_FILTERS = [
  { label: 'All Events', value: 'all' },
  { label: 'Today', value: 'today' },
  { label: 'This Week', value: 'week' },
  { label: 'This Month', value: 'month' },
];

type Props = EventsStackScreenProps<'EventsList'>;

export const EventsScreen: React.FC<Props> = ({ navigation }) => {
  const { user } = useAuth();
  const [events, setEvents] = useState<EventWithDetails[]>([]);
  const [filteredEvents, setFilteredEvents] = useState<EventWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDateFilter, setSelectedDateFilter] = useState('all');
  const [showDateFilter, setShowDateFilter] = useState(false);

  // Load events on component mount
  useEffect(() => {
    if (user?.church_id) {
      loadEvents();
    }
  }, [user?.church_id]);

  // Filter events when search query or date filter changes
  useEffect(() => {
    filterEvents();
  }, [events, searchQuery, selectedDateFilter]);

  const loadEvents = async () => {
    if (!user?.church_id) return;

    try {
      setLoading(true);
      const eventsData = await eventService.getEventsByChurch(user.church_id);
      // Sort events by date and time
      const sortedEvents = eventsData.sort((a, b) => {
        const dateA = new Date(`${a.date} ${a.time}`);
        const dateB = new Date(`${b.date} ${b.time}`);
        return dateA.getTime() - dateB.getTime();
      });
      setEvents(sortedEvents);
    } catch (error) {
      console.error('Error loading events:', error);
      Alert.alert(
        'Error',
        'Failed to load events. Please try again.',
        [{ text: 'OK' }]
      );
    } finally {
      setLoading(false);
    }
  };

  const getDateFilterRange = (filterValue: string) => {
    const today = new Date();
    const todayString = today.toISOString().split('T')[0];

    switch (filterValue) {
      case 'today':
        return { from: todayString, to: todayString };
      case 'week':
        const startOfWeek = new Date(today);
        startOfWeek.setDate(today.getDate() - today.getDay());
        const endOfWeek = new Date(startOfWeek);
        endOfWeek.setDate(startOfWeek.getDate() + 6);
        return {
          from: startOfWeek.toISOString().split('T')[0],
          to: endOfWeek.toISOString().split('T')[0],
        };
      case 'month':
        const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
        const endOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0);
        return {
          from: startOfMonth.toISOString().split('T')[0],
          to: endOfMonth.toISOString().split('T')[0],
        };
      default:
        return null;
    }
  };

  const filterEvents = () => {
    let filtered = [...events];

    // Apply search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase().trim();
      filtered = filtered.filter(
        event =>
          event.title.toLowerCase().includes(query) ||
          event.description.toLowerCase().includes(query) ||
          event.location.toLowerCase().includes(query) ||
          event.creator.name.toLowerCase().includes(query)
      );
    }

    // Apply date filter
    if (selectedDateFilter !== 'all') {
      const dateRange = getDateFilterRange(selectedDateFilter);
      if (dateRange) {
        filtered = filtered.filter(event => {
          return event.date >= dateRange.from && event.date <= dateRange.to;
        });
      }
    }

    setFilteredEvents(filtered);
  };

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadEvents();
    setRefreshing(false);
  }, [user?.church_id]);

  const handleEventPress = (event: EventWithDetails) => {
    navigation.navigate('EventDetail', { eventId: event.id });
  };

  const handleDateFilterPress = (filterValue: string) => {
    setSelectedDateFilter(filterValue);
    setShowDateFilter(false);
  };

  const renderEventCard = ({ item }: { item: EventWithDetails }) => (
    <EventCard event={item} onPress={handleEventPress} />
  );

  const renderDateFilter = ({ item }: { item: typeof DATE_FILTERS[0] }) => (
    <TouchableOpacity
      style={[
        styles.dateFilterItem,
        selectedDateFilter === item.value && styles.dateFilterItemSelected,
      ]}
      onPress={() => handleDateFilterPress(item.value)}
    >
      <Text
        style={[
          styles.dateFilterText,
          selectedDateFilter === item.value && styles.dateFilterTextSelected,
        ]}
      >
        {item.label}
      </Text>
    </TouchableOpacity>
  );

  const renderEmptyState = () => {
    if (loading) return null;

    const hasFilters = searchQuery.trim() || selectedDateFilter !== 'all';
    
    return (
      <View style={styles.emptyState}>
        <Text style={styles.emptyStateTitle}>
          {hasFilters ? 'No events found' : 'No events available'}
        </Text>
        <Text style={styles.emptyStateMessage}>
          {hasFilters
            ? 'Try adjusting your search or filters'
            : 'Check back later for upcoming events'}
        </Text>
        {hasFilters && (
          <TouchableOpacity
            style={styles.clearFiltersButton}
            onPress={() => {
              setSearchQuery('');
              setSelectedDateFilter('all');
            }}
          >
            <Text style={styles.clearFiltersText}>Clear filters</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  };

  const renderLoadingState = () => (
    <View style={styles.loadingState}>
      <ActivityIndicator size="large" color="#6366f1" testID="activity-indicator" />
      <Text style={styles.loadingText}>Loading events...</Text>
    </View>
  );

  if (loading) {
    return renderLoadingState();
  }

  const selectedDateFilterLabel = DATE_FILTERS.find(
    filter => filter.value === selectedDateFilter
  )?.label || 'All Events';

  return (
    <View style={styles.container}>
      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search events..."
          value={searchQuery}
          onChangeText={setSearchQuery}
          returnKeyType="search"
        />
      </View>

      {/* Date Filter */}
      <View style={styles.filterContainer}>
        <TouchableOpacity
          style={styles.dateFilterButton}
          onPress={() => setShowDateFilter(!showDateFilter)}
        >
          <Text style={styles.dateFilterButtonText}>
            {selectedDateFilterLabel} {showDateFilter ? '▲' : '▼'}
          </Text>
        </TouchableOpacity>
      </View>

      {showDateFilter && (
        <View style={styles.dateFilterList}>
          <FlatList
            data={DATE_FILTERS}
            renderItem={renderDateFilter}
            keyExtractor={(item) => item.value}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.dateFilterContent}
          />
        </View>
      )}

      {/* Events Grid */}
      <FlatList
        data={filteredEvents}
        renderItem={renderEventCard}
        keyExtractor={(item) => item.id}
        numColumns={2}
        contentContainerStyle={styles.eventsList}
        columnWrapperStyle={styles.eventsRow}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={['#6366f1']}
            tintColor="#6366f1"
          />
        }
        ListEmptyComponent={renderEmptyState}
        showsVerticalScrollIndicator={false}
        testID="events-list"
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  searchContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  searchInput: {
    height: 44,
    backgroundColor: '#f1f5f9',
    borderRadius: 12,
    paddingHorizontal: 16,
    fontSize: 16,
    color: '#1e293b',
  },
  filterContainer: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  dateFilterButton: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#f1f5f9',
    borderRadius: 8,
  },
  dateFilterButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#475569',
  },
  dateFilterList: {
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  dateFilterContent: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  dateFilterItem: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginRight: 8,
    backgroundColor: '#f1f5f9',
    borderRadius: 20,
  },
  dateFilterItemSelected: {
    backgroundColor: '#6366f1',
  },
  dateFilterText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#475569',
  },
  dateFilterTextSelected: {
    color: '#ffffff',
  },
  eventsList: {
    padding: 16,
  },
  eventsRow: {
    justifyContent: 'space-between',
  },
  eventCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    marginBottom: 16,
    width: CARD_WIDTH,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  eventImage: {
    width: '100%',
    height: 120,
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
    resizeMode: 'cover',
  },
  eventImagePlaceholder: {
    width: '100%',
    height: 120,
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
    backgroundColor: '#f1f5f9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  eventImagePlaceholderText: {
    fontSize: 32,
  },
  eventContent: {
    padding: 12,
  },
  eventHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 6,
  },
  eventTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
    marginRight: 8,
    lineHeight: 20,
  },
  registrationStatus: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  availableStatus: {
    backgroundColor: '#dbeafe',
  },
  interestedStatus: {
    backgroundColor: '#fef3c7',
  },
  attendingStatus: {
    backgroundColor: '#dcfce7',
  },
  registrationStatusText: {
    fontSize: 10,
    fontWeight: '500',
  },
  eventDescription: {
    fontSize: 13,
    color: '#64748b',
    lineHeight: 18,
    marginBottom: 8,
  },
  eventDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  eventDate: {
    fontSize: 13,
    fontWeight: '600',
    color: '#6366f1',
  },
  eventTime: {
    fontSize: 13,
    fontWeight: '500',
    color: '#475569',
  },
  eventLocation: {
    fontSize: 12,
    color: '#64748b',
    marginBottom: 8,
  },
  eventFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  attendeeCount: {
    fontSize: 11,
    color: '#94a3b8',
    fontWeight: '500',
  },
  creatorName: {
    fontSize: 11,
    color: '#6366f1',
    fontWeight: '500',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
    paddingVertical: 64,
  },
  emptyStateTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 8,
    textAlign: 'center',
  },
  emptyStateMessage: {
    fontSize: 16,
    color: '#64748b',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 24,
  },
  clearFiltersButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: '#6366f1',
    borderRadius: 8,
  },
  clearFiltersText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#ffffff',
  },
  loadingState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: '#64748b',
    marginTop: 12,
  },
});