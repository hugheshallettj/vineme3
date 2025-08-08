import { authService } from '../authService';
import { supabase } from '../../config/supabase';

// Mock Supabase
jest.mock('../../config/supabase', () => ({
  supabase: {
    from: jest.fn(() => ({
      insert: jest.fn(() => ({
        select: jest.fn(() => ({
          single: jest.fn(),
        })),
      })),
      update: jest.fn(() => ({
        eq: jest.fn(() => ({
          select: jest.fn(() => ({
            single: jest.fn(),
          })),
        })),
      })),
      select: jest.fn(() => ({
        eq: jest.fn(() => ({
          single: jest.fn(),
        })),
      })),
      delete: jest.fn(() => ({
        eq: jest.fn(),
      })),
    })),
    auth: {
      getUser: jest.fn(),
      resetPasswordForEmail: jest.fn(),
      updateUser: jest.fn(),
      admin: {
        deleteUser: jest.fn(),
      },
    },
  },
}));

describe('AuthService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('validation methods', () => {
    describe('validateEmail', () => {
      it('should validate correct email formats', () => {
        expect(authService.validateEmail('test@example.com')).toBe(true);
        expect(authService.validateEmail('user.name@domain.co.uk')).toBe(true);
        expect(authService.validateEmail('test+tag@example.org')).toBe(true);
      });

      it('should reject invalid email formats', () => {
        expect(authService.validateEmail('invalid-email')).toBe(false);
        expect(authService.validateEmail('test@')).toBe(false);
        expect(authService.validateEmail('@example.com')).toBe(false);
        expect(authService.validateEmail('test.example.com')).toBe(false);
        expect(authService.validateEmail('')).toBe(false);
      });
    });

    describe('validatePassword', () => {
      it('should validate correct passwords', () => {
        const result = authService.validatePassword('password123');
        expect(result.isValid).toBe(true);
        expect(result.message).toBeUndefined();
      });

      it('should reject empty passwords', () => {
        const result = authService.validatePassword('');
        expect(result.isValid).toBe(false);
        expect(result.message).toBe('Password is required');
      });

      it('should reject short passwords', () => {
        const result = authService.validatePassword('12345');
        expect(result.isValid).toBe(false);
        expect(result.message).toBe('Password must be at least 6 characters long');
      });
    });

    describe('validateName', () => {
      it('should validate correct names', () => {
        const result = authService.validateName('John Doe');
        expect(result.isValid).toBe(true);
        expect(result.message).toBeUndefined();
      });

      it('should reject empty names', () => {
        const result = authService.validateName('');
        expect(result.isValid).toBe(false);
        expect(result.message).toBe('Name is required');
      });

      it('should reject names that are too short', () => {
        const result = authService.validateName('A');
        expect(result.isValid).toBe(false);
        expect(result.message).toBe('Name must be at least 2 characters long');
      });

      it('should handle whitespace-only names', () => {
        const result = authService.validateName('   ');
        expect(result.isValid).toBe(false);
        expect(result.message).toBe('Name is required');
      });
    });
  });

  describe('getUserProfile', () => {
    it('should fetch user profile successfully', async () => {
      const mockUser = {
        id: 'test-id',
        name: 'Test User',
        email: 'test@example.com',
        church_id: 'church-1',
        role: 'member' as const,
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T00:00:00Z',
      };

      const mockSelect = jest.fn().mockReturnValue({
        eq: jest.fn().mockReturnValue({
          single: jest.fn().mockResolvedValue({ data: mockUser, error: null }),
        }),
      });

      (supabase.from as jest.Mock).mockReturnValue({
        select: mockSelect,
      });

      const result = await authService.getUserProfile('test-id');

      expect(result).toEqual(mockUser);
      expect(supabase.from).toHaveBeenCalledWith('users');
      expect(mockSelect).toHaveBeenCalledWith('*');
    });

    it('should return null when user does not exist', async () => {
      const mockSelect = jest.fn().mockReturnValue({
        eq: jest.fn().mockReturnValue({
          single: jest.fn().mockResolvedValue({
            data: null,
            error: { code: 'PGRST116' },
          }),
        }),
      });

      (supabase.from as jest.Mock).mockReturnValue({
        select: mockSelect,
      });

      const result = await authService.getUserProfile('non-existent-id');

      expect(result).toBeNull();
    });
  });

  describe('checkOnboardingStatus', () => {
    it('should return true for onboarded user', async () => {
      const mockUser = {
        id: 'test-id',
        name: 'Test User',
        email: 'test@example.com',
        church_id: 'church-1',
        role: 'member' as const,
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T00:00:00Z',
      };

      jest.spyOn(authService, 'getUserProfile').mockResolvedValue(mockUser);

      const result = await authService.checkOnboardingStatus('test-id');

      expect(result).toBe(true);
    });

    it('should return false for user without name', async () => {
      const mockUser = {
        id: 'test-id',
        name: '',
        email: 'test@example.com',
        church_id: 'church-1',
        role: 'member' as const,
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T00:00:00Z',
      };

      jest.spyOn(authService, 'getUserProfile').mockResolvedValue(mockUser);

      const result = await authService.checkOnboardingStatus('test-id');

      expect(result).toBe(false);
    });

    it('should return false for user without church_id', async () => {
      const mockUser = {
        id: 'test-id',
        name: 'Test User',
        email: 'test@example.com',
        church_id: '',
        role: 'member' as const,
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T00:00:00Z',
      };

      jest.spyOn(authService, 'getUserProfile').mockResolvedValue(mockUser);

      const result = await authService.checkOnboardingStatus('test-id');

      expect(result).toBe(false);
    });

    it('should return false when user does not exist', async () => {
      jest.spyOn(authService, 'getUserProfile').mockResolvedValue(null);

      const result = await authService.checkOnboardingStatus('non-existent-id');

      expect(result).toBe(false);
    });
  });
});