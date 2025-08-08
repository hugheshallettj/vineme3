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
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAuth } from '../contexts/AuthContext';
import { groupService } from '../services/groupService';
import { GroupWithDetails, GroupFilters } from '../types';
import { GroupsStackParamList } from '../navigation/types';

type GroupsScreenNavigationProp = NativeStackNavigationProp<GroupsStackParamList, 'GroupsList'>;

interface GroupCardProps {
  group: GroupWithDetails;
  onPress: (group: GroupWithDetails) => void;
}

const GroupCard: React.FC<GroupCardProps> = ({ group, onPress }) => {
  const formatMeetingTime = (day: string, time: string) => {
    return `${day}s at ${time}`;
  };

  const getMembershipStatusText = () => {
    if (group.is_member) {
      return 'Joined';
    }
    if (group.membership_status === 'pending') {
      return 'Pending';
    }
    return 'Join';
  };

  const getMembershipStatusStyle = () => {
    if (group.is_member) {
      return styles.joinedStatus;
    }
    if (group.membership_status === 'pending') {
      return styles.pendingStatus;
    }
    return styles.availableStatus;
  };

  return (
    <TouchableOpacity style={styles.groupCard} onPress={() => onPress(group)}>
      <View style={styles.groupHeader}>
        <Text style={styles.groupTitle} numberOfLines={2}>
          {group.title}
        </Text>
        <View style={[styles.membershipStatus, getMembershipStatusStyle()]}>
          <Text style={styles.membershipStatusText}>
            {getMembershipStatusText()}
          </Text>
        </View>
      </View>
      
      <Text style={styles.groupDescription} numberOfLines={3}>
        {group.description}
      </Text>
      
      <View style={styles.groupDetails}>
        <Text style={styles.meetingTime}>
          {formatMeetingTime(group.meeting_day, group.meeting_time)}
        </Text>
        <Text style={styles.location}>{group.location}</Text>
      </View>
      
      <View style={styles.groupFooter}>
        <Text style={styles.leaderName}>Led by {group.leader.name}</Text>
        <Text style={styles.memberCount}>
          {group.member_count} member{group.member_count !== 1 ? 's' : ''}
        </Text>
      </View>
    </TouchableOpacity>
  );
};

const MEETING_DAYS = [
  'All Days',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

export const GroupsScreen: React.FC = () => {
  const { user } = useAuth();
  const navigation = useNavigation<GroupsScreenNavigationProp>();
  const [groups, setGroups] = useState<GroupWithDetails[]>([]);
  const [filteredGroups, setFilteredGroups] = useState<GroupWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDay, setSelectedDay] = useState('All Days');
  const [showDayFilter, setShowDayFilter] = useState(false);

  // Load groups on component mount
  useEffect(() => {
    if (user?.church_id) {
      loadGroups();
    }
  }, [user?.church_id]);

  // Filter groups when search query or day filter changes
  useEffect(() => {
    filterGroups();
  }, [groups, searchQuery, selectedDay]);

  const loadGroups = async () => {
    if (!user?.church_id) return;

    try {
      setLoading(true);
      const filters: GroupFilters = {
        church_id: user.church_id,
        status: 'active',
      };

      const groupsData = await groupService.getGroupsByChurch(user.church_id, filters);
      setGroups(groupsData);
    } catch (error) {
      console.error('Error loading groups:', error);
      Alert.alert(
        'Error',
        'Failed to load groups. Please try again.',
        [{ text: 'OK' }]
      );
    } finally {
      setLoading(false);
    }
  };

  const filterGroups = () => {
    let filtered = [...groups];

    // Apply search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase().trim();
      filtered = filtered.filter(
        group =>
          group.title.toLowerCase().includes(query) ||
          group.description.toLowerCase().includes(query) ||
          group.leader.name.toLowerCase().includes(query)
      );
    }

    // Apply day filter
    if (selectedDay !== 'All Days') {
      filtered = filtered.filter(
        group => group.meeting_day.toLowerCase() === selectedDay.toLowerCase()
      );
    }

    setFilteredGroups(filtered);
  };

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadGroups();
    setRefreshing(false);
  }, [user?.church_id]);

  const handleGroupPress = (group: GroupWithDetails) => {
    navigation.navigate('GroupDetail', { groupId: group.id });
  };

  const handleDayFilterPress = (day: string) => {
    setSelectedDay(day);
    setShowDayFilter(false);
  };

  const renderGroupCard = ({ item }: { item: GroupWithDetails }) => (
    <GroupCard group={item} onPress={handleGroupPress} />
  );

  const renderDayFilter = ({ item }: { item: string }) => (
    <TouchableOpacity
      style={[
        styles.dayFilterItem,
        selectedDay === item && styles.dayFilterItemSelected,
      ]}
      onPress={() => handleDayFilterPress(item)}
    >
      <Text
        style={[
          styles.dayFilterText,
          selectedDay === item && styles.dayFilterTextSelected,
        ]}
      >
        {item}
      </Text>
    </TouchableOpacity>
  );

  const renderEmptyState = () => {
    if (loading) return null;

    const hasFilters = searchQuery.trim() || selectedDay !== 'All Days';
    
    return (
      <View style={styles.emptyState}>
        <Text style={styles.emptyStateTitle}>
          {hasFilters ? 'No groups found' : 'No groups available'}
        </Text>
        <Text style={styles.emptyStateMessage}>
          {hasFilters
            ? 'Try adjusting your search or filters'
            : 'Check back later for new groups'}
        </Text>
        {hasFilters && (
          <TouchableOpacity
            style={styles.clearFiltersButton}
            onPress={() => {
              setSearchQuery('');
              setSelectedDay('All Days');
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
      <Text style={styles.loadingText}>Loading groups...</Text>
    </View>
  );

  if (loading) {
    return renderLoadingState();
  }

  return (
    <View style={styles.container}>
      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search groups..."
          value={searchQuery}
          onChangeText={setSearchQuery}
          returnKeyType="search"
        />
      </View>

      {/* Day Filter */}
      <View style={styles.filterContainer}>
        <TouchableOpacity
          style={styles.dayFilterButton}
          onPress={() => setShowDayFilter(!showDayFilter)}
        >
          <Text style={styles.dayFilterButtonText}>
            {selectedDay} {showDayFilter ? '▲' : '▼'}
          </Text>
        </TouchableOpacity>
      </View>

      {showDayFilter && (
        <View style={styles.dayFilterList}>
          <FlatList
            data={MEETING_DAYS}
            renderItem={renderDayFilter}
            keyExtractor={(item) => item}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.dayFilterContent}
          />
        </View>
      )}

      {/* Groups List */}
      <FlatList
        data={filteredGroups}
        renderItem={renderGroupCard}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.groupsList}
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
        testID="groups-list"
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
  dayFilterButton: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#f1f5f9',
    borderRadius: 8,
  },
  dayFilterButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#475569',
  },
  dayFilterList: {
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  dayFilterContent: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  dayFilterItem: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginRight: 8,
    backgroundColor: '#f1f5f9',
    borderRadius: 20,
  },
  dayFilterItemSelected: {
    backgroundColor: '#6366f1',
  },
  dayFilterText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#475569',
  },
  dayFilterTextSelected: {
    color: '#ffffff',
  },
  groupsList: {
    padding: 16,
  },
  groupCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  groupHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  groupTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: '600',
    color: '#1e293b',
    marginRight: 12,
  },
  membershipStatus: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  availableStatus: {
    backgroundColor: '#dbeafe',
  },
  pendingStatus: {
    backgroundColor: '#fef3c7',
  },
  joinedStatus: {
    backgroundColor: '#dcfce7',
  },
  membershipStatusText: {
    fontSize: 12,
    fontWeight: '500',
  },
  groupDescription: {
    fontSize: 14,
    color: '#64748b',
    lineHeight: 20,
    marginBottom: 12,
  },
  groupDetails: {
    marginBottom: 12,
  },
  meetingTime: {
    fontSize: 14,
    fontWeight: '500',
    color: '#475569',
    marginBottom: 4,
  },
  location: {
    fontSize: 14,
    color: '#64748b',
  },
  groupFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  leaderName: {
    fontSize: 14,
    color: '#6366f1',
    fontWeight: '500',
  },
  memberCount: {
    fontSize: 12,
    color: '#94a3b8',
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