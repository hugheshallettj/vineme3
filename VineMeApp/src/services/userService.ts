import { supabase } from '../config/supabase';
import { SupabaseService } from './supabaseService';
import { User } from '../types';

// User profile creation data
export interface CreateUserProfileData {
  id: string; // Auth user ID
  email: string;
  name: string;
  church_id: string;
  service?: string;
  avatar_url?: string;
  role?: 'member' | 'leader' | 'admin';
}

// User profile update data
export interface UpdateUserProfileData {
  name?: string;
  church_id?: string;
  service?: string;
  avatar_url?: string;
}

class UserService extends SupabaseService {
  // Create user profile in database
  async createUserProfile(userData: CreateUserProfileData): Promise<User> {
    try {
      return await this.withRetry(async () => {
        const { data, error } = await supabase
          .from('users')
          .insert({
            id: userData.id,
            email: userData.email,
            name: userData.name,
            church_id: userData.church_id,
            service: userData.service,
            avatar_url: userData.avatar_url,
            role: userData.role || 'member',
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

  // Get user profile by ID
  async getUserProfile(userId: string): Promise<User | null> {
    try {
      return await this.withRetry(async () => {
        const { data, error } = await supabase
          .from('users')
          .select('*')
          .eq('id', userId)
          .single();

        if (error) {
          if (error.code === 'PGRST116') {
            // No rows returned
            return null;
          }
          throw error;
        }

        return data;
      });
    } catch (error) {
      throw this.handleError(error);
    }
  }

  // Update user profile
  async updateUserProfile(userId: string, updates: UpdateUserProfileData): Promise<User> {
    try {
      return await this.withRetry(async () => {
        const { data, error } = await supabase
          .from('users')
          .update({
            ...updates,
            updated_at: new Date().toISOString(),
          })
          .eq('id', userId)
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

  // Check if user profile exists
  async userProfileExists(userId: string): Promise<boolean> {
    try {
      const profile = await this.getUserProfile(userId);
      return profile !== null;
    } catch (error) {
      // If there's an error, assume profile doesn't exist
      return false;
    }
  }

  // Get users by church
  async getUsersByChurch(churchId: string): Promise<User[]> {
    try {
      return await this.withRetry(async () => {
        const { data, error } = await supabase
          .from('users')
          .select('*')
          .eq('church_id', churchId)
          .order('name');

        if (error) {
          throw error;
        }

        return data || [];
      });
    } catch (error) {
      throw this.handleError(error);
    }
  }

  // Search users by name
  async searchUsers(query: string, churchId?: string): Promise<User[]> {
    try {
      return await this.withRetry(async () => {
        let queryBuilder = supabase
          .from('users')
          .select('*')
          .ilike('name', `%${query}%`);

        if (churchId) {
          queryBuilder = queryBuilder.eq('church_id', churchId);
        }

        const { data, error } = await queryBuilder
          .order('name')
          .limit(20);

        if (error) {
          throw error;
        }

        return data || [];
      });
    } catch (error) {
      throw this.handleError(error);
    }
  }
}

// Export singleton instance
export const userService = new UserService();