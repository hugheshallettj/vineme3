import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Linking,
} from 'react-native';
import { useRoute, useNavigation, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAuth } from '../contexts/AuthContext';
import { groupService } from '../services/groupService';
import { GroupWithDetails } from '../types';

// Navigation types for GroupDetailScreen
type GroupsStackParamList = {
  GroupsList: undefined;
  GroupDetail: { groupId: string };
  GroupManagement: { groupId: string };
};

type GroupDetailRouteProp = RouteProp<GroupsStackParamList, 'GroupDetail'>;
type GroupDetailNavigationProp = NativeStackNavigationProp<GroupsStackParamList, 'GroupDetail'>;

export const GroupDetailScreen: React.FC = () => {
  const route = useRoute<GroupDetailRouteProp>();
  const navigation = useNavigation<GroupDetailNavigationProp>();
  const { user } = useAuth();
  const { groupId } = route.params;

  const [group, setGroup] = useState<GroupWithDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);

  useEffect(() => {
    loadGroupDetails();
  }, [groupId]);

  const loadGroupDetails = async () => {
    try {
      setLoading(true);
      const groupData = await groupService.getGroupById(groupId);
      if (groupData) {
        setGroup(groupData);
      } else {
        Alert.alert('Error', 'Group not found', [
          { text: 'OK', onPress: () => navigation.goBack() }
        ]);
      }
    } catch (error) {
      console.error('Error loading group details:', error);
      Alert.alert('Error', 'Failed to load group details. Please try again.', [
        { text: 'OK', onPress: () => navigation.goBack() }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleJoinGroup = async () => {
    if (!user || !group) return;

    // Show confirmation dialog
    Alert.alert(
      'Join Group',
      `Are you sure you want to join "${group.title}"? Your request will be sent to the group leader for approval.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Join', onPress: confirmJoinGroup }
      ]
    );
  };

  const confirmJoinGroup = async () => {
    if (!user || !group) return;

    try {
      setJoining(true);
      await groupService.joinGroup({
        group_id: group.id,
        user_id: user.id,
      });

      // Show success message
      Alert.alert(
        'Request Sent!',
        'Your request to join this group has been sent to the group leader. You will be notified when it is approved.',
        [{ text: 'OK' }]
      );

      // Refresh group details to show updated status
      await loadGroupDetails();
    } catch (error: any) {
      console.error('Error joining group:', error);
      const errorMessage = error.message || 'Failed to join group. Please try again.';
      Alert.alert('Error', errorMessage);
    } finally {
      setJoining(false);
    }
  };

  const handleWhatsAppPress = async () => {
    if (!group?.whatsapp_link) return;

    try {
      const supported = await Linking.canOpenURL(group.whatsapp_link);
      if (supported) {
        await Linking.openURL(group.whatsapp_link);
      } else {
        Alert.alert('Error', 'Unable to open WhatsApp link');
      }
    } catch (error) {
      console.error('Error opening WhatsApp link:', error);
      Alert.alert('Error', 'Unable to open WhatsApp link');
    }
  };

  const formatMeetingTime = (day: string, time: string) => {
    return `${day}s at ${time}`;
  };

  const getJoinButtonText = () => {
    if (!group) return 'Join Group';
    
    if (group.is_member) {
      return 'Already Joined';
    }
    if (group.membership_status === 'pending') {
      return 'Request Pending';
    }
    return 'Join Group';
  };

  const getJoinButtonStyle = () => {
    if (!group) return styles.joinButton;
    
    if (group.is_member) {
      return [styles.joinButton, styles.joinedButton];
    }
    if (group.membership_status === 'pending') {
      return [styles.joinButton, styles.pendingButton];
    }
    return styles.joinButton;
  };

  const canJoinGroup = () => {
    return group && !group.is_member && group.membership_status !== 'pending';
  };

  const isGroupLeader = () => {
    return user && group && (
      user.id === group.leader_id || 
      user.role === 'leader' || 
      user.role === 'admin'
    );
  };

  const handleManageGroup = () => {
    navigation.navigate('GroupManagement', { groupId: group!.id });
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#6366f1" />
        <Text style={styles.loadingText}>Loading group details...</Text>
      </View>
    );
  }

  if (!group) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>Group not found</Text>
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
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      {/* Group Header */}
      <View style={styles.header}>
        <Text style={styles.title}>{group.title}</Text>
        <View style={styles.membershipBadge}>
          <Text style={styles.membershipBadgeText}>
            {group.is_member ? 'Member' : group.membership_status === 'pending' ? 'Pending' : 'Available'}
          </Text>
        </View>
      </View>

      {/* Group Description */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>About This Group</Text>
        <Text style={styles.description}>{group.description}</Text>
      </View>

      {/* Meeting Details */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Meeting Details</Text>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>When:</Text>
          <Text style={styles.detailValue}>
            {formatMeetingTime(group.meeting_day, group.meeting_time)}
          </Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Where:</Text>
          <Text style={styles.detailValue}>{group.location}</Text>
        </View>
      </View>

      {/* Leader Information */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Group Leader</Text>
        <View style={styles.leaderInfo}>
          <View style={styles.leaderAvatar}>
            <Text style={styles.leaderInitial}>
              {group.leader.name.charAt(0).toUpperCase()}
            </Text>
          </View>
          <Text style={styles.leaderName}>{group.leader.name}</Text>
        </View>
      </View>

      {/* Group Stats */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Group Information</Text>
        <View style={styles.statsContainer}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{group.member_count}</Text>
            <Text style={styles.statLabel}>
              Member{group.member_count !== 1 ? 's' : ''}
            </Text>
          </View>
          {group.max_members && (
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{group.max_members}</Text>
              <Text style={styles.statLabel}>Max Members</Text>
            </View>
          )}
        </View>
      </View>

      {/* WhatsApp Link */}
      {group.whatsapp_link && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Group Communication</Text>
          <TouchableOpacity
            style={styles.whatsappButton}
            onPress={handleWhatsAppPress}
          >
            <Text style={styles.whatsappButtonText}>Join WhatsApp Group</Text>
          </TouchableOpacity>
          <Text style={styles.whatsappNote}>
            Join the WhatsApp group to stay connected with other members
          </Text>
        </View>
      )}

      {/* Leader Management Tools */}
      {isGroupLeader() && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Leader Tools</Text>
          <TouchableOpacity
            style={styles.manageButton}
            onPress={handleManageGroup}
          >
            <Text style={styles.manageButtonText}>Manage Group</Text>
          </TouchableOpacity>
          <Text style={styles.manageNote}>
            View member requests, manage members, and share group invitations
          </Text>
        </View>
      )}

      {/* Action Buttons */}
      <View style={styles.actionContainer}>
        {canJoinGroup() && (
          <TouchableOpacity
            style={getJoinButtonStyle()}
            onPress={handleJoinGroup}
            disabled={joining}
          >
            {joining ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <Text style={styles.joinButtonText}>{getJoinButtonText()}</Text>
            )}
          </TouchableOpacity>
        )}
        
        {!canJoinGroup() && (
          <View style={getJoinButtonStyle()}>
            <Text style={styles.joinButtonText}>{getJoinButtonText()}</Text>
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
  contentContainer: {
    padding: 16,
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 24,
  },
  title: {
    flex: 1,
    fontSize: 28,
    fontWeight: '700',
    color: '#1e293b',
    marginRight: 16,
  },
  membershipBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#dbeafe',
    borderRadius: 16,
  },
  membershipBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1d4ed8',
  },
  section: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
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
  detailRow: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  detailLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#64748b',
    width: 80,
  },
  detailValue: {
    flex: 1,
    fontSize: 16,
    color: '#1e293b',
  },
  leaderInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  leaderAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#6366f1',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  leaderInitial: {
    fontSize: 20,
    fontWeight: '600',
    color: '#ffffff',
  },
  leaderName: {
    fontSize: 18,
    fontWeight: '500',
    color: '#1e293b',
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
  },
  whatsappButton: {
    backgroundColor: '#25d366',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 8,
  },
  whatsappButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
  },
  whatsappNote: {
    fontSize: 14,
    color: '#64748b',
    textAlign: 'center',
    fontStyle: 'italic',
  },
  actionContainer: {
    marginTop: 8,
    marginBottom: 32,
  },
  joinButton: {
    backgroundColor: '#6366f1',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 56,
  },
  joinedButton: {
    backgroundColor: '#10b981',
  },
  pendingButton: {
    backgroundColor: '#f59e0b',
  },
  joinButtonText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#ffffff',
  },
  manageButton: {
    backgroundColor: '#f59e0b',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 8,
  },
  manageButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
  },
  manageNote: {
    fontSize: 14,
    color: '#64748b',
    textAlign: 'center',
    fontStyle: 'italic',
  },
});