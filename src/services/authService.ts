import { supabase } from '../config/supabase';
import { User } from '../types';
import { SupabaseService } from './supabaseService';

export class AuthService extends SupabaseService {
  // Create user profile in database after successful signup
  async createUserProfile(userId: string, userData: {
    email: string;
    name: string;
    church_id?: string;
  }): Promise<User> {
    try {
      const { data, error } = await supabase
        .from('users')
        .insert({
          id: userId,
          email: userData.email,
          name: userData.name,
          church_id: userData.church_id || null,
          role: 'member',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .select()
        .single();

      if (error) {
        throw this.handleError(error);
      }

      return data as User;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  // Update user profile
  async updateUserProfile(userId: string, updates: Partial<User>): Promise<User> {
    try {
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
        throw this.handleError(error);
      }

      return data as User;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  // Get user profile by ID
  async getUserProfile(userId: string): Promise<User | null> {
    try {
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('id', userId)
        .single();

      if (error) {
        // If user doesn't exist, return null
        if (error.code === 'PGRST116') {
          return null;
        }
        throw this.handleError(error);
      }

      return data as User;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  // Check if user has completed onboarding
  async checkOnboardingStatus(userId: string): Promise<boolean> {
    try {
      const user = await this.getUserProfile(userId);
      
      if (!user) {
        return false;
      }

      // User is considered onboarded if they have name and church_id
      return !!(user.name && user.church_id);
    } catch (error) {
      console.error('Error checking onboarding status:', error);
      return false;
    }
  }

  // Complete onboarding by updating user profile
  async completeOnboarding(userId: string, onboardingData: {
    name: string;
    church_id: string;
    service?: string;
  }): Promise<User> {
    try {
      const updateData: Partial<User> = {
        name: onboardingData.name,
        church_id: onboardingData.church_id,
      };
      
      if (onboardingData.service) {
        updateData.service = onboardingData.service;
      }
      
      return await this.updateUserProfile(userId, updateData);
    } catch (error) {
      throw this.handleError(error);
    }
  }

  // Validate email format
  validateEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email.trim());
  }

  // Validate password strength
  validatePassword(password: string): { isValid: boolean; message?: string } {
    if (!password) {
      return { isValid: false, message: 'Password is required' };
    }
    
    if (password.length < 6) {
      return { isValid: false, message: 'Password must be at least 6 characters long' };
    }
    
    return { isValid: true };
  }

  // Validate name
  validateName(name: string): { isValid: boolean; message?: string } {
    if (!name || !name.trim()) {
      return { isValid: false, message: 'Name is required' };
    }
    
    if (name.trim().length < 2) {
      return { isValid: false, message: 'Name must be at least 2 characters long' };
    }
    
    return { isValid: true };
  }

  // Reset password
  async resetPassword(email: string): Promise<void> {
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: 'vineme://reset-password',
      });

      if (error) {
        throw this.handleError(error);
      }
    } catch (error) {
      throw this.handleError(error);
    }
  }

  // Update password
  async updatePassword(newPassword: string): Promise<void> {
    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (error) {
        throw this.handleError(error);
      }
    } catch (error) {
      throw this.handleError(error);
    }
  }

  // Delete user account
  async deleteAccount(): Promise<void> {
    try {
      // First delete user profile from database
      const { data: { user } } = await supabase.auth.getUser();
      
      if (user) {
        const { error: deleteError } = await supabase
          .from('users')
          .delete()
          .eq('id', user.id);

        if (deleteError) {
          console.error('Error deleting user profile:', deleteError);
          // Continue with auth deletion even if profile deletion fails
        }
      }

      // Then delete from auth
      const { error } = await supabase.auth.admin.deleteUser(user?.id || '');

      if (error) {
        throw this.handleError(error);
      }
    } catch (error) {
      throw this.handleError(error);
    }
  }
}

// Export singleton instance
export const authService = new AuthService();