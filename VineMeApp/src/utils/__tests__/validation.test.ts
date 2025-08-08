import {
  validateSignUpForm,
  validateSignInForm,
  validateProfileForm,
  validateGroupForm,
  validateEventForm,
  validateOnboardingForm,
  validateEmail,
  validatePassword,
} from '../validation';

describe('Validation Functions', () => {
  describe('validateEmail', () => {
    it('should validate correct email', () => {
      const result = validateEmail('test@example.com');
      expect(result).toBeNull();
    });

    it('should reject invalid email', () => {
      const result = validateEmail('invalid-email');
      expect(result).toEqual({
        field: 'email',
        message: 'Please enter a valid email address',
      });
    });

    it('should reject empty email', () => {
      const result = validateEmail('');
      expect(result).toEqual({
        field: 'email',
        message: 'Email is required',
      });
    });
  });

  describe('validatePassword', () => {
    it('should validate strong password', () => {
      const result = validatePassword('StrongPass123');
      expect(result).toBeNull();
    });

    it('should reject short password', () => {
      const result = validatePassword('short');
      expect(result).toEqual({
        field: 'password',
        message: 'Password must be at least 8 characters long',
      });
    });

    it('should reject password without uppercase', () => {
      const result = validatePassword('lowercase123');
      expect(result).toEqual({
        field: 'password',
        message: 'Password must contain at least one uppercase letter, one lowercase letter, and one number',
      });
    });
  });

  describe('validateSignUpForm', () => {
    it('should validate correct sign up form', () => {
      const formData = {
        email: 'test@example.com',
        password: 'StrongPass123',
        confirmPassword: 'StrongPass123',
        name: 'John Doe',
        church_id: 'church-1',
      };

      const result = validateSignUpForm(formData);
      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should reject form with mismatched passwords', () => {
      const formData = {
        email: 'test@example.com',
        password: 'StrongPass123',
        confirmPassword: 'DifferentPass123',
        name: 'John Doe',
        church_id: 'church-1',
      };

      const result = validateSignUpForm(formData);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContainEqual({
        field: 'confirmPassword',
        message: 'Passwords do not match',
      });
    });
  });

  describe('validateGroupForm', () => {
    it('should validate correct group form', () => {
      const formData = {
        title: 'Bible Study Group',
        description: 'A weekly Bible study group for young adults',
        meeting_day: 'Wednesday',
        meeting_time: '7:00 PM',
        location: 'Church Fellowship Hall',
        whatsapp_link: 'https://chat.whatsapp.com/example',
        max_members: '15',
      };

      const result = validateGroupForm(formData);
      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should reject form with invalid WhatsApp link', () => {
      const formData = {
        title: 'Bible Study Group',
        description: 'A weekly Bible study group for young adults',
        meeting_day: 'Wednesday',
        meeting_time: '7:00 PM',
        location: 'Church Fellowship Hall',
        whatsapp_link: 'https://invalid-link.com',
        max_members: '15',
      };

      const result = validateGroupForm(formData);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContainEqual({
        field: 'whatsapp_link',
        message: 'Please enter a valid WhatsApp group link',
      });
    });
  });

  describe('validateEventForm', () => {
    it('should validate correct event form', () => {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      
      const formData = {
        title: 'Church Picnic',
        description: 'Annual church picnic with food and games for the whole family',
        date: tomorrow.toISOString().split('T')[0],
        time: '12:00 PM',
        location: 'Central Park',
        whatsapp_link: '',
        max_attendees: '100',
      };

      const result = validateEventForm(formData);
      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should reject event with past date', () => {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      
      const formData = {
        title: 'Church Picnic',
        description: 'Annual church picnic with food and games for the whole family',
        date: yesterday.toISOString().split('T')[0],
        time: '12:00 PM',
        location: 'Central Park',
        whatsapp_link: '',
        max_attendees: '100',
      };

      const result = validateEventForm(formData);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContainEqual({
        field: 'date',
        message: 'Event date cannot be in the past',
      });
    });
  });
});