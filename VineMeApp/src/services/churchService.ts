import { supabase } from '../config/supabase';
import { SupabaseService } from './supabaseService';

// Church interface
export interface Church {
  id: string;
  name: string;
  address?: string;
  city?: string;
  state?: string;
  created_at: string;
}

class ChurchService extends SupabaseService {
  // Get all churches
  async getChurches(): Promise<Church[]> {
    try {
      return await this.withRetry(async () => {
        const { data, error } = await supabase
          .from('churches')
          .select('*')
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

  // Get church by ID
  async getChurchById(churchId: string): Promise<Church | null> {
    try {
      return await this.withRetry(async () => {
        const { data, error } = await supabase
          .from('churches')
          .select('*')
          .eq('id', churchId)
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

  // Search churches by name
  async searchChurches(query: string): Promise<Church[]> {
    try {
      return await this.withRetry(async () => {
        const { data, error } = await supabase
          .from('churches')
          .select('*')
          .ilike('name', `%${query}%`)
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
export const churchService = new ChurchService();