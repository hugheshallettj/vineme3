import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Share,
  RefreshControl,
} from 'react-native';
import { useRoute, useNavigation, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAuth } from '../contexts/AuthContext';
import { groupService } from '../services/groupService';
import { GroupWithDetails, GroupMembershipWithUser } from '../types';

// Navigation types
type GroupsStackParamList = {
  GroupsList: undefined;
  GroupDetail: { groupId: string };
  GroupManagement: { groupId: string };
};

type GroupManagementRouteProp = RouteProp<GroupsStackParamList, 'GroupManagement'>;
type GroupManagementNavigationProp = NativeStackNavigationProp<GroupsStackParamList, 'GroupManagement'>;

export const GroupManagementScreen: React.FC = () => {
  const route = useRoute<GroupManagementRouteProp>();
  const navigation = useNavigation<GroupManagementNavigationProp>();
  const { user } = useAuth();
  const { groupId } = route.params;

  const [group, setGroup] = useState<GroupWithDetails | null>(null);
  const [members, setMembers] = useState<GroupMembershipWithUser[]>([]);
  const [pendingRequests, setPendingRequests] = useState<GroupMembershipWithUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [processingRequest, setProcessingRequest] = useState<string | null>(null);

  useEffect(() => {
    loadGroupData();
  }, [groupId]);

  const loadGroupData = async () => {
    try {
      setLoading(true);
      await Promise.all([
        loadGroupDetails(),
        loadMembers(),
        loadPendingRequests(),
      ]);
    } catch (error) {
      console.error('Error loading group data:', error);
      Alert.alert('Error', 'Failed to load group data. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const loadGroupDetails = async () => {
    const groupData = await groupService.getGroupById(groupId);
    if (groupData) {
      setGroup(groupData);
    } else {
      Alert.alert('Error', 'Group not found', [
        { text: 'OK', onPress: () => navigation.goBack() }
      ]);
    }
  };

  const loadMembers = async () => {
    const membersData = await groupService.getGroupMembers(groupId);
    setMembers(membersData);
  };

  const loadPendingRequests = async () => {
    const requestsData = await groupService.getPendingMembershipRequests(groupId);
    setPendingRequests(requestsData);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadGroupData();
    setRefreshing(false);
  };

  const handleApproveRequest = async (membershipId: string, userName: string) => {
    Alert.alert(
      'Approve Request',
      `Are you sure you want to approve ${userName}'s request to join this group?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Approve', onPress: () => processRequest(membershipId, 'approved') }
      ]
    );
  };

  const handleRejectRequest = async (membershipId: string, userName: string) => {
    Alert.alert(
      'Reject Request',
      `Are you sure you want to reject ${userName}'s request to join this group?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Reject', style: 'destructive', onPress: () => processRequest(membershipId, 'rejected') }
      ]
    );
  };

  const processRequest = async (membershipId: string, status: 'approved' | 'rejected') => {
    try {
      setProcessingRequest(membershipId);
      await groupService.updateMembershipStatus(membershipId, status);
      
      Alert.alert(
        'Success',
        `Request has been ${status}.`,
        [{ text: 'OK' }]
      );

      // Refresh data
      await loadGroupData();
    } catch (error: any) {
      console.error('Error processing request:', error);
      Alert.alert('Error', error.message || 'Failed to process request. Please try again.');
    } finally {
      setProcessingRequest(null);
    }
  };

  const generateReferralLink = async () => {
    if (!group) return;

    try {
      const shareMessage = groupService.getGroupReferralMessage(group);

      await Share.share({
        message: shareMessage,
        title: `Join ${group.title}`,
      });
    } catch (error) {
      console.error('Error sharing group:', error);
      Alert.alert('Error', 'Failed to share group link. Please try again.');
    }
  };

  const renderMemberItem = (member: GroupMembershipWithUser) => (
    <View key={member.id} style={styles.memberItem}>
      <View style={styles.memberInfo}>
        <View style={styles.memberAvatar}>
          <Text style={styles.memberInitial}>
            {member.user.name.charAt(0).toUpperCase()}
          </Text>
        </View>
        <View style={styles.memberDetails}>
          <Text style={styles.memberName}>{member.user.name}</Text>
          <Text style={styles.memberEmail}>{member.user.email}</Text>
          <Text style={styles.memberRole}>
            {member.role === 'leader' ? 'Group Leader' : 'Member'}
          </Text>
        </View>
      </View>
      {member.role === 'leader' && (
        <View style={styles.leaderBadge}>
          <Text style={styles.leaderBadgeText}>Leader</Text>
        </View>
      )}
    </View>
  );

  const renderPendingRequestItem = (request: GroupMembershipWithUser) => (
    <View key={request.id} style={styles.requestItem}>
      <View style={styles.memberInfo}>
        <View style={styles.memberAvatar}>
          <Text style={styles.memberInitial}>
            {request.user.name.charAt(0).toUpperCase()}
          </Text>
        </View>
        <View style={styles.memberDetails}>
          <Text style={styles.memberName}>{request.user.name}</Text>
          <Text style={styles.memberEmail}>{request.user.email}</Text>
          <Text style={styles.requestDate}>
            Requested: {new Date(request.joined_at).toLocaleDateString()}
          </Text>
        </View>
      </View>
      <View style={styles.requestActions}>
        <TouchableOpacity
          style={[styles.actionButton, styles.approveButton]}
          onPress={() => handleApproveRequest(request.id, request.user.name)}
          disabled={processingRequest === request.id}
        >
          {processingRequest === request.id ? (
            <ActivityIndicator size="small" color="#ffffff" />
          ) : (
            <Text style={styles.actionButtonText}>Approve</Text>
          )}
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.actionButton, styles.rejectButton]}
          onPress={() => handleRejectRequest(request.id, request.user.name)}
          disabled={processingRequest === request.id}
        >
          <Text style={styles.actionButtonText}>Reject</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  // Check if current user is the group leader
  const isGroupLeader = user && group && (
    user.id === group.leader_id || 
    members.some(m => m.user_id === user.id && m.role === 'leader')
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#6366f1" />
        <Text style={styles.loadingText}>Loading group management...</Text>
      </View>
    );
  }

  if (!group || !isGroupLeader) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>
          {!group ? 'Group not found' : 'You do not have permission to manage this group'}
        </Text>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.backButtonText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView 
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      {/* Group Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Manage {group.title}</Text>
        <Text style={styles.subtitle}>Group Leader Tools</Text>
      </View>

      {/* Quick Actions */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        <TouchableOpacity
          style={styles.actionCard}
          onPress={generateReferralLink}
        >
          <Text style={styles.actionCardTitle}>Share Group</Text>
          <Text style={styles.actionCardDescription}>
            Generate a referral link to invite new members
          </Text>
        </TouchableOpacity>
      </View>

      {/* Pending Requests */}
      {pendingRequests.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            Pending Requests ({pendingRequests.length})
          </Text>
          {pendingRequests.map(renderPendingRequestItem)}
        </View>
      )}

      {/* Current Members */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>
          Current Members ({members.length})
        </Text>
        {members.length > 0 ? (
          members.map(renderMemberItem)
        ) : (
          <Text style={styles.emptyText}>No members yet</Text>
        )}
      </View>

      {/* Group Statistics */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Group Statistics</Text>
        <View style={styles.statsContainer}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{members.length}</Text>
            <Text style={styles.statLabel}>Total Members</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{pendingRequests.length}</Text>
            <Text style={styles.statLabel}>Pending Requests</Text>
          </View>
          {group.max_members && (
            <View style={styles.statItem}>
              <Text style={styles.statValue}>
                {Math.max(0, group.max_members - members.length)}
              </Text>
              <Text style={styles.statLabel}>Available Spots</Text>
            </View>
          )}
        </View>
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
    padding: 32,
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
    fontWeight: '500',
    color: '#ffffff',
  },
  header: {
    padding: 16,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 16,
    color: '#64748b',
  },
  section: {
    backgroundColor: '#ffffff',
    marginTop: 16,
    paddingHorizontal: 16,
    paddingVertical: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 16,
  },
  actionCard: {
    backgroundColor: '#f8fafc',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  actionCardTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 4,
  },
  actionCardDescription: {
    fontSize: 14,
    color: '#64748b',
  },
  memberItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  requestItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  memberInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  memberAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#6366f1',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  memberInitial: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
  },
  memberDetails: {
    flex: 1,
  },
  memberName: {
    fontSize: 16,
    fontWeight: '500',
    color: '#1e293b',
  },
  memberEmail: {
    fontSize: 14,
    color: '#64748b',
    marginTop: 2,
  },
  memberRole: {
    fontSize: 12,
    color: '#6366f1',
    marginTop: 2,
    fontWeight: '500',
  },
  requestDate: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 2,
  },
  leaderBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: '#fbbf24',
    borderRadius: 12,
  },
  leaderBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#ffffff',
  },
  requestActions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    minWidth: 70,
    alignItems: 'center',
  },
  approveButton: {
    backgroundColor: '#10b981',
  },
  rejectButton: {
    backgroundColor: '#ef4444',
  },
  actionButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#ffffff',
  },
  emptyText: {
    fontSize: 16,
    color: '#64748b',
    textAlign: 'center',
    fontStyle: 'italic',
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700',
    color: '#6366f1',
  },
  statLabel: {
    fontSize: 14,
    color: '#64748b',
    marginTop: 4,
    textAlign: 'center',
  },
});