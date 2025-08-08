import { supabase } from '../config/supabase';
import { SupabaseService } from './supabaseService';
import { 
  Group, 
  GroupMembership, 
  GroupWithDetails, 
  GroupMembershipWithUser,
  CreateGroupPayload,
  UpdateGroupPayload,
  JoinGroupPayload,
  GroupFilters
} from '../types';

class GroupService extends SupabaseService {
  // Get groups filtered by church
  async getGroupsByChurch(churchId: string, filters?: GroupFilters): Promise<GroupWithDetails[]> {
    try {
      return await this.withRetry(async () => {
        let query = supabase
          .from('groups')
          .select(`
            *,
            leader:users!groups_leader_id_fkey(id, name, avatar_url),
            group_memberships(count)
          `)
          .eq('church_id', churchId);

        // Apply filters
        if (filters?.status) {
          query = query.eq('status', filters.status);
        } else {
          // Default to active groups only
          query = query.eq('status', 'active');
        }

        if (filters?.meeting_day) {
          query = query.eq('meeting_day', filters.meeting_day);
        }

        if (filters?.search) {
          query = query.or(`title.ilike.%${filters.search}%,description.ilike.%${filters.search}%`);
        }

        const { data, error } = await query.order('title');

        if (error) {
          throw error;
        }

        // Transform the data to include member count and user membership status
        const currentUser = await this.getCurrentSession();
        const userId = currentUser?.user?.id;

        const groupsWithDetails: GroupWithDetails[] = await Promise.all(
          (data || []).map(async (group: any) => {
            // Get member count
            const { count: memberCount } = await supabase
              .from('group_memberships')
              .select('*', { count: 'exact', head: true })
              .eq('group_id', group.id)
              .eq('status', 'approved');

            // Check if current user is a member
            let isMember = false;
            let membershipStatus: 'pending' | 'approved' | 'rejected' | undefined;

            if (userId) {
              const { data: membership } = await supabase
                .from('group_memberships')
                .select('status')
                .eq('group_id', group.id)
                .eq('user_id', userId)
                .single();

              if (membership) {
                membershipStatus = membership.status;
                isMember = membership.status === 'approved';
              }
            }

            return {
              ...group,
              leader: group.leader,
              member_count: memberCount || 0,
              is_member: isMember,
              membership_status: membershipStatus,
            };
          })
        );

        return groupsWithDetails;
      });
    } catch (error) {
      throw this.handleError(error);
    }
  }

  // Get single group by ID with details
  async getGroupById(groupId: string): Promise<GroupWithDetails | null> {
    try {
      return await this.withRetry(async () => {
        const { data, error } = await supabase
          .from('groups')
          .select(`
            *,
            leader:users!groups_leader_id_fkey(id, name, avatar_url)
          `)
          .eq('id', groupId)
          .single();

        if (error) {
          if (error.code === 'PGRST116') {
            return null;
          }
          throw error;
        }

        // Get member count
        const { count: memberCount } = await supabase
          .from('group_memberships')
          .select('*', { count: 'exact', head: true })
          .eq('group_id', groupId)
          .eq('status', 'approved');

        // Check if current user is a member
        const currentUser = await this.getCurrentSession();
        const userId = currentUser?.user?.id;
        let isMember = false;
        let membershipStatus: 'pending' | 'approved' | 'rejected' | undefined;

        if (userId) {
          const { data: membership } = await supabase
            .from('group_memberships')
            .select('status')
            .eq('group_id', groupId)
            .eq('user_id', userId)
            .single();

          if (membership) {
            membershipStatus = membership.status;
            isMember = membership.status === 'approved';
          }
        }

        return {
          ...data,
          leader: data.leader,
          member_count: memberCount || 0,
          is_member: isMember,
          membership_status: membershipStatus,
        };
      });
    } catch (error) {
      throw this.handleError(error);
    }
  }

  // Create new group
  async createGroup(groupData: CreateGroupPayload): Promise<Group> {
    try {
      return await this.withRetry(async () => {
        const currentUser = await this.getCurrentSession();
        if (!currentUser?.user?.id) {
          throw new Error('User must be authenticated to create a group');
        }

        const { data, error } = await supabase
          .from('groups')
          .insert({
            ...groupData,
            leader_id: currentUser.user.id,
            status: 'pending', // Groups need admin approval
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          })
          .select()
          .single();

        if (error) {
          throw error;
        }

        // Automatically add creator as approved member with leader role
        await this.joinGroup({
          group_id: data.id,
          user_id: currentUser.user.id,
        }, 'leader', 'approved');

        return data;
      });
    } catch (error) {
      throw this.handleError(error);
    }
  }

  // Update group (leader or admin only)
  async updateGroup(groupId: string, updates: UpdateGroupPayload): Promise<Group> {
    try {
      return await this.withRetry(async () => {
        const { data, error } = await supabase
          .from('groups')
          .update({
            ...updates,
            updated_at: new Date().toISOString(),
          })
          .eq('id', groupId)
          .select()
          .single();

        if (error) {
          throw error;
        }

        return data;
      });
    } catch (error) {
      throw this.handleError(error);
    }
  }

  // Join group (request membership)
  async joinGroup(
    joinData: JoinGroupPayload, 
    role: 'member' | 'leader' = 'member',
    status: 'pending' | 'approved' = 'pending'
  ): Promise<GroupMembership> {
    try {
      return await this.withRetry(async () => {
        // Check if user is already a member
        const { data: existingMembership } = await supabase
          .from('group_memberships')
          .select('*')
          .eq('group_id', joinData.group_id)
          .eq('user_id', joinData.user_id)
          .single();

        if (existingMembership) {
          throw new Error('User is already a member or has a pending request');
        }

        const { data, error } = await supabase
          .from('group_memberships')
          .insert({
            group_id: joinData.group_id,
            user_id: joinData.user_id,
            status,
            role,
            joined_at: new Date().toISOString(),
          })
          .select()
          .single();

        if (error) {
          throw error;
        }

        return data;
      });
    } catch (error) {
      throw this.handleError(error);
    }
  }

  // Get group members
  async getGroupMembers(groupId: string): Promise<GroupMembershipWithUser[]> {
    try {
      return await this.withRetry(async () => {
        const { data, error } = await supabase
          .from('group_memberships')
          .select(`
            *,
            user:users(id, name, email, avatar_url)
          `)
          .eq('group_id', groupId)
          .eq('status', 'approved')
          .order('joined_at');

        if (error) {
          throw error;
        }

        return data || [];
      });
    } catch (error) {
      throw this.handleError(error);
    }
  }

  // Get pending membership requests for a group (leader/admin only)
  async getPendingMembershipRequests(groupId: string): Promise<GroupMembershipWithUser[]> {
    try {
      return await this.withRetry(async () => {
        const { data, error } = await supabase
          .from('group_memberships')
          .select(`
            *,
            user:users(id, name, email, avatar_url)
          `)
          .eq('group_id', groupId)
          .eq('status', 'pending')
          .order('joined_at');

        if (error) {
          throw error;
        }

        return data || [];
      });
    } catch (error) {
      throw this.handleError(error);
    }
  }

  // Approve or reject membership request (leader/admin only)
  async updateMembershipStatus(
    membershipId: string, 
    status: 'approved' | 'rejected'
  ): Promise<GroupMembership> {
    try {
      return await this.withRetry(async () => {
        const { data, error } = await supabase
          .from('group_memberships')
          .update({ status })
          .eq('id', membershipId)
          .select()
          .single();

        if (error) {
          throw error;
        }

        return data;
      });
    } catch (error) {
      throw this.handleError(error);
    }
  }

  // Leave group
  async leaveGroup(groupId: string, userId: string): Promise<void> {
    try {
      await this.withRetry(async () => {
        const { error } = await supabase
          .from('group_memberships')
          .delete()
          .eq('group_id', groupId)
          .eq('user_id', userId);

        if (error) {
          throw error;
        }
      });
    } catch (error) {
      throw this.handleError(error);
    }
  }

  // Get groups user has joined
  async getUserGroups(userId: string): Promise<GroupWithDetails[]> {
    try {
      return await this.withRetry(async () => {
        const { data, error } = await supabase
          .from('group_memberships')
          .select(`
            group:groups(
              *,
              leader:users!groups_leader_id_fkey(id, name, avatar_url)
            )
          `)
          .eq('user_id', userId)
          .eq('status', 'approved');

        if (error) {
          throw error;
        }

        // Transform and add member counts
        const groupsWithDetails: GroupWithDetails[] = await Promise.all(
          (data || []).map(async (membership: any) => {
            const group = membership.group;
            
            // Get member count
            const { count: memberCount } = await supabase
              .from('group_memberships')
              .select('*', { count: 'exact', head: true })
              .eq('group_id', group.id)
              .eq('status', 'approved');

            return {
              ...group,
              leader: group.leader,
              member_count: memberCount || 0,
              is_member: true,
              membership_status: 'approved' as const,
            };
          })
        );

        return groupsWithDetails;
      });
    } catch (error) {
      throw this.handleError(error);
    }
  }

  // Delete group (admin only)
  async deleteGroup(groupId: string): Promise<void> {
    try {
      await this.withRetry(async () => {
        // First delete all memberships
        await supabase
          .from('group_memberships')
          .delete()
          .eq('group_id', groupId);

        // Then delete the group
        const { error } = await supabase
          .from('groups')
          .delete()
          .eq('id', groupId);

        if (error) {
          throw error;
        }
      });
    } catch (error) {
      throw this.handleError(error);
    }
  }

  // Get groups by status (admin only)
  async getGroupsByStatus(status: 'active' | 'pending' | 'inactive'): Promise<GroupWithDetails[]> {
    try {
      return await this.withRetry(async () => {
        const { data, error } = await supabase
          .from('groups')
          .select(`
            *,
            leader:users!groups_leader_id_fkey(id, name, avatar_url)
          `)
          .eq('status', status)
          .order('created_at', { ascending: false });

        if (error) {
          throw error;
        }

        // Add member counts
        const groupsWithDetails: GroupWithDetails[] = await Promise.all(
          (data || []).map(async (group: any) => {
            const { count: memberCount } = await supabase
              .from('group_memberships')
              .select('*', { count: 'exact', head: true })
              .eq('group_id', group.id)
              .eq('status', 'approved');

            return {
              ...group,
              leader: group.leader,
              member_count: memberCount || 0,
              is_member: false,
              membership_status: undefined,
            };
          })
        );

        return groupsWithDetails;
      });
    } catch (error) {
      throw this.handleError(error);
    }
  }

  // Generate referral link for group
  generateGroupReferralLink(groupId: string, groupTitle: string): string {
    // In a real app, this would be a proper deep link
    // For now, we'll create a shareable link format
    const baseUrl = 'https://vineme.app'; // This would be your app's website
    return `${baseUrl}/join-group/${groupId}`;
  }

  // Get referral message for sharing
  getGroupReferralMessage(group: GroupWithDetails): string {
    const referralLink = this.generateGroupReferralLink(group.id, group.title);
    
    return `Join our Bible study group "${group.title}"!

📅 Meeting: ${group.meeting_day}s at ${group.meeting_time}
📍 Location: ${group.location}
👥 Led by: ${group.leader.name}

${group.description}

Click here to join: ${referralLink}

#VineMe #BibleStudy #Community`;
  }
}

// Export singleton instance
export const groupService = new GroupService();