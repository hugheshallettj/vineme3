import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  Alert,
  RefreshControl,
  ActivityIndicator,
  Image,
} from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import { friendshipService } from '../services/friendshipService';
import { useFriendshipNotifications } from '../hooks/useFriendshipNotifications';
import {
  User,
  FriendshipWithUser,
  FriendWithStatus,
} from '../types';

interface SocialScreenProps {}

type TabType = 'friends' | 'requests' | 'search';

export const SocialScreen: React.FC<SocialScreenProps> = () => {
  const { user } = useAuth();
  const { 
    pendingRequestCount, 
    updatePendingRequestCount,
    refreshPendingCount 
  } = useFriendshipNotifications();
  
  const [activeTab, setActiveTab] = useState<TabType>('friends');
  const [friends, setFriends] = useState<User[]>([]);
  const [pendingRequests, setPendingRequests] = useState<FriendshipWithUser[]>([]);
  const [sentRequests, setSentRequests] = useState<FriendshipWithUser[]>([]);
  const [searchResults, setSearchResults] = useState<FriendWithStatus[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [searchLoading, setSearchLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  // Load initial data
  useEffect(() => {
    if (user?.id) {
      loadSocialData();
    }
  }, [user?.id]);

  // Load all social data
  const loadSocialData = useCallback(async () => {
    if (!user?.id) return;

    setLoading(true);
    try {
      const [friendsData, pendingData, sentData] = await Promise.all([
        friendshipService.getUserFriends(user.id),
        friendshipService.getPendingFriendRequests(user.id),
        friendshipService.getSentFriendRequests(user.id),
      ]);

      setFriends(friendsData);
      setPendingRequests(pendingData);
      setSentRequests(sentData);
    } catch (error) {
      console.error('Error loading social data:', error);
      Alert.alert('Error', 'Failed to load social data. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  // Handle refresh
  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadSocialData();
    setRefreshing(false);
  }, [loadSocialData]);

  // Search for users
  const handleSearch = useCallback(async (query: string) => {
    if (!user?.id || query.trim().length < 2) {
      setSearchResults([]);
      return;
    }

    setSearchLoading(true);
    try {
      const results = await friendshipService.searchPotentialFriends(
        query.trim(),
        user.id,
        user.church_id
      );
      setSearchResults(results);
    } catch (error) {
      console.error('Error searching users:', error);
      Alert.alert('Error', 'Failed to search users. Please try again.');
    } finally {
      setSearchLoading(false);
    }
  }, [user?.id, user?.church_id]);

  // Debounced search
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (activeTab === 'search') {
        handleSearch(searchQuery);
      }
    }, 500);

    return () => clearTimeout(timeoutId);
  }, [searchQuery, activeTab, handleSearch]);

  // Send friend request with validation
  const handleSendFriendRequest = async (addresseeId: string) => {
    if (!user?.id) return;

    setActionLoading(addresseeId);
    try {
      // Validate the request first
      const validation = await friendshipService.validateFriendRequest(addresseeId);
      
      if (!validation.canSend) {
        Alert.alert('Cannot Send Request', validation.reason || 'Unknown error');
        return;
      }

      await friendshipService.sendFriendRequest({ addressee_id: addresseeId });
      
      // Update search results to reflect the new pending status
      setSearchResults(prev => 
        prev.map(result => 
          result.user.id === addresseeId 
            ? { ...result, friendship_status: 'pending' }
            : result
        )
      );

      // Reload sent requests
      const sentData = await friendshipService.getSentFriendRequests(user.id);
      setSentRequests(sentData);

      Alert.alert('Success', 'Friend request sent successfully!');
    } catch (error: any) {
      console.error('Error sending friend request:', error);
      Alert.alert(
        'Error', 
        error.message || 'Failed to send friend request. Please try again.'
      );
    } finally {
      setActionLoading(null);
    }
  };

  // Accept friend request
  const handleAcceptFriendRequest = async (friendshipId: string) => {
    setActionLoading(friendshipId);
    try {
      await friendshipService.respondToFriendRequest({
        friendship_id: friendshipId,
        status: 'accepted',
      });

      // Update pending request count
      updatePendingRequestCount(-1);
      
      Alert.alert('Success', 'Friend request accepted!');
      await loadSocialData(); // Reload all data
    } catch (error: any) {
      console.error('Error accepting friend request:', error);
      Alert.alert(
        'Error', 
        error.message || 'Failed to accept friend request. Please try again.'
      );
    } finally {
      setActionLoading(null);
    }
  };

  // Reject friend request
  const handleRejectFriendRequest = async (friendshipId: string) => {
    setActionLoading(friendshipId);
    try {
      await friendshipService.respondToFriendRequest({
        friendship_id: friendshipId,
        status: 'rejected',
      });

      // Update pending request count
      updatePendingRequestCount(-1);

      Alert.alert('Success', 'Friend request rejected.');
      await loadSocialData(); // Reload all data
    } catch (error: any) {
      console.error('Error rejecting friend request:', error);
      Alert.alert(
        'Error', 
        error.message || 'Failed to reject friend request. Please try again.'
      );
    } finally {
      setActionLoading(null);
    }
  };

  // Cancel sent friend request
  const handleCancelFriendRequest = async (friendshipId: string) => {
    setActionLoading(friendshipId);
    try {
      await friendshipService.cancelFriendRequest(friendshipId);
      
      Alert.alert('Success', 'Friend request cancelled.');
      await loadSocialData(); // Reload all data
    } catch (error: any) {
      console.error('Error cancelling friend request:', error);
      Alert.alert(
        'Error', 
        error.message || 'Failed to cancel friend request. Please try again.'
      );
    } finally {
      setActionLoading(null);
    }
  };

  // Remove friend
  const handleRemoveFriend = async (friendId: string) => {
    if (!user?.id) return;

    Alert.alert(
      'Remove Friend',
      'Are you sure you want to remove this friend?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            setActionLoading(friendId);
            try {
              await friendshipService.removeFriendshipByUsers(user.id, friendId);
              Alert.alert('Success', 'Friend removed successfully.');
              await loadSocialData(); // Reload all data
            } catch (error: any) {
              console.error('Error removing friend:', error);
              Alert.alert(
                'Error', 
                error.message || 'Failed to remove friend. Please try again.'
              );
            } finally {
              setActionLoading(null);
            }
          },
        },
      ]
    );
  };

  // Batch accept all pending requests
  const handleAcceptAllRequests = async () => {
    if (pendingRequests.length === 0) return;

    Alert.alert(
      'Accept All Requests',
      `Are you sure you want to accept all ${pendingRequests.length} friend requests?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Accept All',
          style: 'default',
          onPress: async () => {
            setActionLoading('batch-accept');
            try {
              const responses = pendingRequests.map(request => ({
                friendship_id: request.id,
                status: 'accepted' as const,
              }));

              const result = await friendshipService.batchRespondToFriendRequests(responses);
              
              if (result.successful.length > 0) {
                updatePendingRequestCount(-result.successful.length);
                Alert.alert(
                  'Success', 
                  `Accepted ${result.successful.length} friend requests!`
                );
              }

              if (result.failed.length > 0) {
                Alert.alert(
                  'Partial Success',
                  `${result.successful.length} requests accepted, ${result.failed.length} failed.`
                );
              }

              await loadSocialData();
            } catch (error: any) {
              console.error('Error accepting all requests:', error);
              Alert.alert('Error', 'Failed to accept all requests. Please try again.');
            } finally {
              setActionLoading(null);
            }
          },
        },
      ]
    );
  };

  // Render user avatar
  const renderAvatar = (avatarUrl?: string, name?: string) => {
    if (avatarUrl) {
      return (
        <Image source={{ uri: avatarUrl }} style={styles.avatar} />
      );
    }
    
    const initials = name
      ? name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
      : '?';
    
    return (
      <View style={[styles.avatar, styles.avatarPlaceholder]}>
        <Text style={styles.avatarText}>{initials}</Text>
      </View>
    );
  };

  // Render friend item
  const renderFriendItem = ({ item }: { item: User }) => (
    <View style={styles.userItem}>
      {renderAvatar(item.avatar_url, item.name)}
      <View style={styles.userInfo}>
        <Text style={styles.userName}>{item.name}</Text>
        <Text style={styles.userEmail}>{item.email}</Text>
      </View>
      <TouchableOpacity
        style={[styles.actionButton, styles.removeButton]}
        onPress={() => handleRemoveFriend(item.id)}
      >
        <Text style={styles.removeButtonText}>Remove</Text>
      </TouchableOpacity>
    </View>
  );

  // Render pending request item
  const renderPendingRequestItem = ({ item }: { item: FriendshipWithUser }) => {
    const isLoading = actionLoading === item.id;
    
    return (
      <View style={styles.userItem}>
        {renderAvatar(item.requester.avatar_url, item.requester.name)}
        <View style={styles.userInfo}>
          <Text style={styles.userName}>{item.requester.name}</Text>
          <Text style={styles.requestTime}>
            {new Date(item.created_at).toLocaleDateString()}
          </Text>
        </View>
        <View style={styles.requestActions}>
          <TouchableOpacity
            style={[
              styles.actionButton, 
              styles.acceptButton,
              isLoading && styles.disabledButton
            ]}
            onPress={() => handleAcceptFriendRequest(item.id)}
            disabled={isLoading || actionLoading !== null}
          >
            {isLoading ? (
              <ActivityIndicator size="small" color="#ffffff" testID="activity-indicator" />
            ) : (
              <Text style={styles.acceptButtonText}>Accept</Text>
            )}
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.actionButton, 
              styles.rejectButton,
              isLoading && styles.disabledButton
            ]}
            onPress={() => handleRejectFriendRequest(item.id)}
            disabled={isLoading || actionLoading !== null}
          >
            {isLoading ? (
              <ActivityIndicator size="small" color="#ffffff" testID="activity-indicator" />
            ) : (
              <Text style={styles.rejectButtonText}>Reject</Text>
            )}
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  // Render sent request item
  const renderSentRequestItem = ({ item }: { item: FriendshipWithUser }) => {
    const isLoading = actionLoading === item.id;
    
    return (
      <View style={styles.userItem}>
        {renderAvatar(item.addressee.avatar_url, item.addressee.name)}
        <View style={styles.userInfo}>
          <Text style={styles.userName}>{item.addressee.name}</Text>
          <Text style={styles.requestTime}>
            Sent {new Date(item.created_at).toLocaleDateString()}
          </Text>
        </View>
        <TouchableOpacity
          style={[
            styles.actionButton, 
            styles.cancelButton,
            isLoading && styles.disabledButton
          ]}
          onPress={() => handleCancelFriendRequest(item.id)}
          disabled={isLoading || actionLoading !== null}
        >
          {isLoading ? (
            <ActivityIndicator size="small" color="#ffffff" testID="activity-indicator" />
          ) : (
            <Text style={styles.cancelButtonText}>Cancel</Text>
          )}
        </TouchableOpacity>
      </View>
    );
  };

  // Render search result item
  const renderSearchResultItem = ({ item }: { item: FriendWithStatus }) => {
    const { user: searchUser, friendship_status } = item;
    const isLoading = actionLoading === searchUser.id;
    
    let actionButton;
    if (friendship_status === 'accepted') {
      actionButton = (
        <View style={[styles.actionButton, styles.friendsButton]}>
          <Text style={styles.friendsButtonText}>Friends</Text>
        </View>
      );
    } else if (friendship_status === 'pending') {
      actionButton = (
        <View style={[styles.actionButton, styles.pendingButton]}>
          <Text style={styles.pendingButtonText}>Pending</Text>
        </View>
      );
    } else {
      actionButton = (
        <TouchableOpacity
          style={[
            styles.actionButton, 
            styles.addButton,
            isLoading && styles.disabledButton
          ]}
          onPress={() => handleSendFriendRequest(searchUser.id)}
          disabled={isLoading || actionLoading !== null}
        >
          {isLoading ? (
            <ActivityIndicator size="small" color="#ffffff" testID="activity-indicator" />
          ) : (
            <Text style={styles.addButtonText}>Add Friend</Text>
          )}
        </TouchableOpacity>
      );
    }

    return (
      <View style={styles.userItem}>
        {renderAvatar(searchUser.avatar_url, searchUser.name)}
        <View style={styles.userInfo}>
          <Text style={styles.userName}>{searchUser.name}</Text>
          <Text style={styles.userEmail}>{searchUser.email}</Text>
        </View>
        {actionButton}
      </View>
    );
  };

  // Render tab content
  const renderTabContent = () => {
    if (loading && !refreshing) {
      return (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#6366f1" />
          <Text style={styles.loadingText}>Loading...</Text>
        </View>
      );
    }

    switch (activeTab) {
      case 'friends':
        return (
          <FlatList
            data={friends}
            renderItem={renderFriendItem}
            keyExtractor={(item) => item.id}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
            }
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyText}>No friends yet</Text>
                <Text style={styles.emptySubtext}>
                  Search for people to connect with!
                </Text>
              </View>
            }
            contentContainerStyle={friends.length === 0 ? styles.emptyList : undefined}
          />
        );

      case 'requests':
        return (
          <View style={styles.requestsContainer}>
            {pendingRequests.length > 0 && (
              <View style={styles.requestSection}>
                <View style={styles.sectionHeader}>
                  <Text style={styles.sectionTitle}>
                    Pending Requests ({pendingRequests.length})
                  </Text>
                  {pendingRequests.length > 1 && (
                    <TouchableOpacity
                      style={[
                        styles.batchActionButton,
                        actionLoading === 'batch-accept' && styles.disabledButton
                      ]}
                      onPress={handleAcceptAllRequests}
                      disabled={actionLoading !== null}
                    >
                      {actionLoading === 'batch-accept' ? (
                        <ActivityIndicator size="small" color="#ffffff" testID="activity-indicator" />
                      ) : (
                        <Text style={styles.batchActionText}>Accept All</Text>
                      )}
                    </TouchableOpacity>
                  )}
                </View>
                <FlatList
                  data={pendingRequests}
                  renderItem={renderPendingRequestItem}
                  keyExtractor={(item) => item.id}
                  scrollEnabled={false}
                />
              </View>
            )}
            
            {sentRequests.length > 0 && (
              <View style={styles.requestSection}>
                <Text style={styles.sectionTitle}>
                  Sent Requests ({sentRequests.length})
                </Text>
                <FlatList
                  data={sentRequests}
                  renderItem={renderSentRequestItem}
                  keyExtractor={(item) => item.id}
                  scrollEnabled={false}
                />
              </View>
            )}

            {pendingRequests.length === 0 && sentRequests.length === 0 && (
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyText}>No pending requests</Text>
                <Text style={styles.emptySubtext}>
                  Friend requests will appear here
                </Text>
              </View>
            )}
          </View>
        );

      case 'search':
        return (
          <View style={styles.searchContainer}>
            <View style={styles.searchInputContainer}>
              <TextInput
                style={styles.searchInput}
                placeholder="Search for people..."
                value={searchQuery}
                onChangeText={setSearchQuery}
                autoCapitalize="words"
                autoCorrect={false}
              />
              {searchLoading && (
                <ActivityIndicator
                  size="small"
                  color="#6366f1"
                  style={styles.searchLoader}
                />
              )}
            </View>
            
            {searchQuery.length >= 2 ? (
              <FlatList
                data={searchResults}
                renderItem={renderSearchResultItem}
                keyExtractor={(item) => item.user.id}
                ListEmptyComponent={
                  !searchLoading ? (
                    <View style={styles.emptyContainer}>
                      <Text style={styles.emptyText}>No users found</Text>
                      <Text style={styles.emptySubtext}>
                        Try a different search term
                      </Text>
                    </View>
                  ) : null
                }
                contentContainerStyle={
                  searchResults.length === 0 && !searchLoading ? styles.emptyList : undefined
                }
              />
            ) : (
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyText}>Start typing to search</Text>
                <Text style={styles.emptySubtext}>
                  Enter at least 2 characters to find people
                </Text>
              </View>
            )}
          </View>
        );

      default:
        return null;
    }
  };

  return (
    <View style={styles.container}>
      {/* Tab Navigation */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'friends' && styles.activeTab]}
          onPress={() => setActiveTab('friends')}
        >
          <Text style={[styles.tabText, activeTab === 'friends' && styles.activeTabText]}>
            Friends ({friends.length})
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[styles.tab, activeTab === 'requests' && styles.activeTab]}
          onPress={() => setActiveTab('requests')}
        >
          <View style={styles.tabContent}>
            <Text style={[styles.tabText, activeTab === 'requests' && styles.activeTabText]}>
              Requests ({pendingRequestCount})
            </Text>
            {pendingRequestCount > 0 && (
              <View style={styles.notificationBadge}>
                <Text style={styles.badgeText}>{pendingRequestCount}</Text>
              </View>
            )}
          </View>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[styles.tab, activeTab === 'search' && styles.activeTab]}
          onPress={() => setActiveTab('search')}
        >
          <Text style={[styles.tabText, activeTab === 'search' && styles.activeTabText]}>
            Search
          </Text>
        </TouchableOpacity>
      </View>

      {/* Tab Content */}
      <View style={styles.content}>
        {renderTabContent()}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  tab: {
    flex: 1,
    paddingVertical: 16,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  activeTab: {
    borderBottomColor: '#6366f1',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6b7280',
  },
  activeTabText: {
    color: '#6366f1',
    fontWeight: '600',
  },
  content: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#6b7280',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  emptyList: {
    flexGrow: 1,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
    textAlign: 'center',
  },
  emptySubtext: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
    lineHeight: 20,
  },
  userItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    marginRight: 12,
  },
  avatarPlaceholder: {
    backgroundColor: '#e5e7eb',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 2,
  },
  userEmail: {
    fontSize: 14,
    color: '#6b7280',
  },
  requestTime: {
    fontSize: 12,
    color: '#9ca3af',
  },
  actionButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
    minWidth: 80,
    alignItems: 'center',
  },
  addButton: {
    backgroundColor: '#6366f1',
  },
  addButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
  removeButton: {
    backgroundColor: '#ef4444',
  },
  removeButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
  acceptButton: {
    backgroundColor: '#10b981',
    marginRight: 8,
  },
  acceptButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
  rejectButton: {
    backgroundColor: '#ef4444',
  },
  rejectButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
  cancelButton: {
    backgroundColor: '#f59e0b',
  },
  cancelButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
  friendsButton: {
    backgroundColor: '#e5e7eb',
  },
  friendsButtonText: {
    color: '#6b7280',
    fontSize: 14,
    fontWeight: '600',
  },
  pendingButton: {
    backgroundColor: '#fef3c7',
  },
  pendingButtonText: {
    color: '#d97706',
    fontSize: 14,
    fontWeight: '600',
  },
  requestActions: {
    flexDirection: 'row',
  },
  requestsContainer: {
    flex: 1,
  },
  requestSection: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#f9fafb',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  searchContainer: {
    flex: 1,
  },
  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: '#f9fafb',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  searchLoader: {
    marginLeft: 12,
  },
  tabContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  notificationBadge: {
    backgroundColor: '#ef4444',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 6,
  },
  badgeText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#f9fafb',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  batchActionButton: {
    backgroundColor: '#10b981',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    minWidth: 80,
    alignItems: 'center',
  },
  batchActionText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
  },
  disabledButton: {
    opacity: 0.6,
  },
});