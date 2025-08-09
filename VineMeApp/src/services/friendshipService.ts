import { supabase } from '../config/supabase';
import { SupabaseService } from './supabaseService';
import { 
  Friendship, 
  FriendshipWithUser, 
  FriendWithStatus,
  SendFriendRequestPayload,
  RespondToFriendRequestPayload,
  User
} from '../types';

class FriendshipService extends SupabaseService {
  // Send friend request
  async sendFriendRequest(requestData: SendFriendRequestPayload): Promise<Friendship> {
    try {
      return await this.withRetry(async () => {
        const currentUser = await this.getCurrentSession();
        if (!currentUser?.user?.id) {
          throw new Error('User must be authenticated to send friend requests');
        }

        const requesterId = currentUser.user.id;
        const addresseeId = requestData.addressee_id;

        // Check if users are the same
        if (requesterId === addresseeId) {
          throw new Error('Cannot send friend request to yourself');
        }

        // Check if friendship already exists (in either direction)
        const { data: existingFriendship } = await supabase
          .from('friendships')
          .select('*')
          .or(`and(requester_id.eq.${requesterId},addressee_id.eq.${addresseeId}),and(requester_id.eq.${addresseeId},addressee_id.eq.${requesterId})`)
          .single();

        if (existingFriendship) {
          if (existingFriendship.status === 'pending') {
            throw new Error('Friend request already pending');
          } else if (existingFriendship.status === 'accepted') {
            throw new Error('You are already friends with this user');
          } else if (existingFriendship.status === 'rejected') {
            // Allow sending a new request if previous was rejected
            const { data, error } = await supabase
              .from('friendships')
              .update({
                requester_id: requesterId,
                addressee_id: addresseeId,
                status: 'pending',
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString(),
              })
              .eq('id', existingFriendship.id)
              .select()
              .single();

            if (error) {
              throw error;
            }

            return data;
          }
        }

        // Create new friend request
        const { data, error } = await supabase
          .from('friendships')
          .insert({
            requester_id: requesterId,
            addressee_id: addresseeId,
            status: 'pending',
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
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

  // Respond to friend request (accept or reject)
  async respondToFriendRequest(responseData: RespondToFriendRequestPayload): Promise<Friendship> {
    try {
      return await this.withRetry(async () => {
        const currentUser = await this.getCurrentSession();
        if (!currentUser?.user?.id) {
          throw new Error('User must be authenticated to respond to friend requests');
        }

        // First verify the friendship exists and user is the addressee
        const { data: existingFriendship, error: fetchError } = await supabase
          .from('friendships')
          .select('*')
          .eq('id', responseData.friendship_id)
          .eq('addressee_id', currentUser.user.id)
          .eq('status', 'pending')
          .single();

        if (fetchError) {
          if (fetchError.code === 'PGRST116') {
            throw new Error('Friend request not found or already processed');
          }
          throw fetchError;
        }

        if (!existingFriendship) {
          throw new Error('Friend request not found or you are not authorized to respond to it');
        }

        // Update the friendship status
        const { data, error } = await supabase
          .from('friendships')
          .update({
            status: responseData.status,
            updated_at: new Date().toISOString(),
          })
          .eq('id', responseData.friendship_id)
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

  // Get user's friends (accepted friendships)
  async getUserFriends(userId: string): Promise<User[]> {
    try {
      return await this.withRetry(async () => {
        const { data, error } = await supabase
          .from('friendships')
          .select(`
            requester:users!friendships_requester_id_fkey(id, name, email, avatar_url, church_id),
            addressee:users!friendships_addressee_id_fkey(id, name, email, avatar_url, church_id)
          `)
          .or(`requester_id.eq.${userId},addressee_id.eq.${userId}`)
          .eq('status', 'accepted');

        if (error) {
          throw error;
        }

        // Extract the friend (the other user in the friendship)
        const friends: User[] = (data || []).map((friendship: any) => {
          return friendship.requester.id === userId 
            ? friendship.addressee 
            : friendship.requester;
        });

        return friends;
      });
    } catch (error) {
      throw this.handleError(error);
    }
  }

  // Get pending friend requests received by user
  async getPendingFriendRequests(userId: string): Promise<FriendshipWithUser[]> {
    try {
      return await this.withRetry(async () => {
        const { data, error } = await supabase
          .from('friendships')
          .select(`
            *,
            requester:users!friendships_requester_id_fkey(id, name, avatar_url),
            addressee:users!friendships_addressee_id_fkey(id, name, avatar_url)
          `)
          .eq('addressee_id', userId)
          .eq('status', 'pending')
          .order('created_at', { ascending: false });

        if (error) {
          throw error;
        }

        return data || [];
      });
    } catch (error) {
      throw this.handleError(error);
    }
  }

  // Get friend requests sent by user
  async getSentFriendRequests(userId: string): Promise<FriendshipWithUser[]> {
    try {
      return await this.withRetry(async () => {
        const { data, error } = await supabase
          .from('friendships')
          .select(`
            *,
            requester:users!friendships_requester_id_fkey(id, name, avatar_url),
            addressee:users!friendships_addressee_id_fkey(id, name, avatar_url)
          `)
          .eq('requester_id', userId)
          .eq('status', 'pending')
          .order('created_at', { ascending: false });

        if (error) {
          throw error;
        }

        return data || [];
      });
    } catch (error) {
      throw this.handleError(error);
    }
  }

  // Get friendship status between two users
  async getFriendshipStatus(userId1: string, userId2: string): Promise<{
    status: 'none' | 'pending' | 'accepted' | 'rejected';
    friendship?: Friendship;
    isPendingFromUser?: boolean; // true if userId1 sent the request
  }> {
    try {
      return await this.withRetry(async () => {
        const { data, error } = await supabase
          .from('friendships')
          .select('*')
          .or(`and(requester_id.eq.${userId1},addressee_id.eq.${userId2}),and(requester_id.eq.${userId2},addressee_id.eq.${userId1})`)
          .single();

        if (error) {
          if (error.code === 'PGRST116') {
            return { status: 'none' as const };
          }
          throw error;
        }

        return {
          status: data.status,
          friendship: data,
          isPendingFromUser: data.requester_id === userId1,
        };
      });
    } catch (error) {
      throw this.handleError(error);
    }
  }

  // Remove friendship (unfriend)
  async removeFriendship(friendshipId: string): Promise<void> {
    try {
      await this.withRetry(async () => {
        const { error } = await supabase
          .from('friendships')
          .delete()
          .eq('id', friendshipId);

        if (error) {
          throw error;
        }
      });
    } catch (error) {
      throw this.handleError(error);
    }
  }

  // Remove friendship by user IDs
  async removeFriendshipByUsers(userId1: string, userId2: string): Promise<void> {
    try {
      await this.withRetry(async () => {
        const { error } = await supabase
          .from('friendships')
          .delete()
          .or(`and(requester_id.eq.${userId1},addressee_id.eq.${userId2}),and(requester_id.eq.${userId2},addressee_id.eq.${userId1})`);

        if (error) {
          throw error;
        }
      });
    } catch (error) {
      throw this.handleError(error);
    }
  }

  // Search for potential friends (users not already friends with)
  async searchPotentialFriends(
    query: string, 
    currentUserId: string, 
    churchId?: string
  ): Promise<FriendWithStatus[]> {
    try {
      return await this.withRetry(async () => {
        // First get all users matching the search query
        let userQuery = supabase
          .from('users')
          .select('id, name, email, avatar_url, church_id')
          .ilike('name', `%${query}%`)
          .neq('id', currentUserId); // Exclude current user

        if (churchId) {
          userQuery = userQuery.eq('church_id', churchId);
        }

        const { data: users, error: usersError } = await userQuery
          .order('name')
          .limit(20);

        if (usersError) {
          throw usersError;
        }

        if (!users || users.length === 0) {
          return [];
        }

        // Get friendship statuses for all users
        const userIds = users.map(user => user.id);
        const { data: friendships, error: friendshipsError } = await supabase
          .from('friendships')
          .select('*')
          .or(`requester_id.in.(${userIds.join(',')}),addressee_id.in.(${userIds.join(',')})`)
          .or(`requester_id.eq.${currentUserId},addressee_id.eq.${currentUserId}`);

        if (friendshipsError) {
          throw friendshipsError;
        }

        // Map users with their friendship status
        const usersWithStatus: FriendWithStatus[] = users.map(user => {
          const friendship = (friendships || []).find(f => 
            (f.requester_id === currentUserId && f.addressee_id === user.id) ||
            (f.requester_id === user.id && f.addressee_id === currentUserId)
          );

          let friendshipStatus: 'accepted' | 'pending' | 'none' = 'none';
          let friendshipId: string | undefined;

          if (friendship) {
            friendshipStatus = friendship.status === 'accepted' ? 'accepted' : 'pending';
            friendshipId = friendship.id;
          }

          const result: FriendWithStatus = {
            user,
            friendship_status: friendshipStatus,
          };

          if (friendshipId) {
            result.friendship_id = friendshipId;
          }

          return result;
        });

        return usersWithStatus;
      });
    } catch (error) {
      throw this.handleError(error);
    }
  }

  // Get mutual friends between two users
  async getMutualFriends(userId1: string, userId2: string): Promise<User[]> {
    try {
      return await this.withRetry(async () => {
        // Get friends of user1
        const friends1 = await this.getUserFriends(userId1);
        const friends1Ids = friends1.map(f => f.id);

        if (friends1Ids.length === 0) {
          return [];
        }

        // Get friends of user2 that are also friends with user1
        const { data, error } = await supabase
          .from('friendships')
          .select(`
            requester:users!friendships_requester_id_fkey(id, name, email, avatar_url, church_id),
            addressee:users!friendships_addressee_id_fkey(id, name, email, avatar_url, church_id)
          `)
          .or(`requester_id.eq.${userId2},addressee_id.eq.${userId2}`)
          .eq('status', 'accepted');

        if (error) {
          throw error;
        }

        // Extract mutual friends
        const mutualFriends: User[] = (data || [])
          .map((friendship: any) => {
            return friendship.requester.id === userId2 
              ? friendship.addressee 
              : friendship.requester;
          })
          .filter((friend: User) => friends1Ids.includes(friend.id));

        return mutualFriends;
      });
    } catch (error) {
      throw this.handleError(error);
    }
  }

  // Get friendship statistics for a user
  async getFriendshipStats(userId: string): Promise<{
    friendsCount: number;
    pendingRequestsCount: number;
    sentRequestsCount: number;
  }> {
    try {
      return await this.withRetry(async () => {
        // Count accepted friendships
        const { count: friendsCount } = await supabase
          .from('friendships')
          .select('*', { count: 'exact', head: true })
          .or(`requester_id.eq.${userId},addressee_id.eq.${userId}`)
          .eq('status', 'accepted');

        // Count pending requests received
        const { count: pendingRequestsCount } = await supabase
          .from('friendships')
          .select('*', { count: 'exact', head: true })
          .eq('addressee_id', userId)
          .eq('status', 'pending');

        // Count pending requests sent
        const { count: sentRequestsCount } = await supabase
          .from('friendships')
          .select('*', { count: 'exact', head: true })
          .eq('requester_id', userId)
          .eq('status', 'pending');

        return {
          friendsCount: friendsCount || 0,
          pendingRequestsCount: pendingRequestsCount || 0,
          sentRequestsCount: sentRequestsCount || 0,
        };
      });
    } catch (error) {
      throw this.handleError(error);
    }
  }

  // Cancel sent friend request
  async cancelFriendRequest(friendshipId: string): Promise<void> {
    try {
      await this.withRetry(async () => {
        const currentUser = await this.getCurrentSession();
        if (!currentUser?.user?.id) {
          throw new Error('User must be authenticated');
        }

        // First verify the friendship exists and user is the requester
        const { data: existingFriendship, error: fetchError } = await supabase
          .from('friendships')
          .select('*')
          .eq('id', friendshipId)
          .eq('requester_id', currentUser.user.id)
          .eq('status', 'pending')
          .single();

        if (fetchError) {
          if (fetchError.code === 'PGRST116') {
            throw new Error('Friend request not found or already processed');
          }
          throw fetchError;
        }

        if (!existingFriendship) {
          throw new Error('Friend request not found or you are not authorized to cancel it');
        }

        const { error } = await supabase
          .from('friendships')
          .delete()
          .eq('id', friendshipId);

        if (error) {
          throw error;
        }
      });
    } catch (error) {
      throw this.handleError(error);
    }
  }

  // Batch respond to multiple friend requests
  async batchRespondToFriendRequests(
    responses: Array<{ friendship_id: string; status: 'accepted' | 'rejected' }>
  ): Promise<{ successful: string[]; failed: Array<{ friendship_id: string; error: string }> }> {
    const successful: string[] = [];
    const failed: Array<{ friendship_id: string; error: string }> = [];

    for (const response of responses) {
      try {
        await this.respondToFriendRequest(response);
        successful.push(response.friendship_id);
      } catch (error: any) {
        failed.push({
          friendship_id: response.friendship_id,
          error: error.message || 'Unknown error occurred',
        });
      }
    }

    return { successful, failed };
  }

  // Validate friendship request before sending
  async validateFriendRequest(addresseeId: string): Promise<{
    canSend: boolean;
    reason?: string;
    existingStatus?: 'pending' | 'accepted' | 'rejected';
  }> {
    try {
      return await this.withRetry(async () => {
        const currentUser = await this.getCurrentSession();
        if (!currentUser?.user?.id) {
          return { canSend: false, reason: 'User must be authenticated' };
        }

        const requesterId = currentUser.user.id;

        // Check if users are the same
        if (requesterId === addresseeId) {
          return { canSend: false, reason: 'Cannot send friend request to yourself' };
        }

        // Check if addressee exists
        const { data: addressee, error: userError } = await supabase
          .from('users')
          .select('id')
          .eq('id', addresseeId)
          .single();

        if (userError || !addressee) {
          return { canSend: false, reason: 'User not found' };
        }

        // Check existing friendship
        const { data: existingFriendship } = await supabase
          .from('friendships')
          .select('status')
          .or(`and(requester_id.eq.${requesterId},addressee_id.eq.${addresseeId}),and(requester_id.eq.${addresseeId},addressee_id.eq.${requesterId})`)
          .single();

        if (existingFriendship) {
          const status = existingFriendship.status;
          if (status === 'pending') {
            return { 
              canSend: false, 
              reason: 'Friend request already pending',
              existingStatus: status 
            };
          } else if (status === 'accepted') {
            return { 
              canSend: false, 
              reason: 'You are already friends with this user',
              existingStatus: status 
            };
          } else if (status === 'rejected') {
            // Allow sending a new request if previous was rejected
            return { canSend: true };
          }
        }

        return { canSend: true };
      });
    } catch (error) {
      return { 
        canSend: false, 
        reason: 'Error validating friend request' 
      };
    }
  }
}

// Export singleton instance
export const friendshipService = new FriendshipService();