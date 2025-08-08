import { supabase } from '../supabase';
import { supabaseService } from '../../services/supabaseService';

describe('Supabase Configuration', () => {
  it('should create supabase client instance', () => {
    expect(supabase).toBeDefined();
    expect(supabase.auth).toBeDefined();
    expect(supabase.from).toBeDefined();
  });

  it('should have supabaseService instance', () => {
    expect(supabaseService).toBeDefined();
    expect(typeof supabaseService.healthCheck).toBe('function');
    expect(typeof supabaseService.getCurrentSession).toBe('function');
    expect(typeof supabaseService.signOut).toBe('function');
  });
});