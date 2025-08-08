import {
  ValidationResult,
  ValidationError,
  SignUpFormData,
  SignInFormData,
  ProfileFormData,
  GroupFormData,
  EventFormData,
  OnboardingFormData,
} from '../types';

// =============================================================================
// VALIDATION UTILITIES
// =============================================================================

// Email validation regex
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// URL validation regex
const URL_REGEX = /^https?:\/\/.+/;

// WhatsApp link validation regex
const WHATSAPP_REGEX = /^https:\/\/chat\.whatsapp\.com\/.+/;

// Helper function to create validation result
const createValidationResult = (errors: ValidationError[]): ValidationResult => ({
  isValid: errors.length === 0,
  errors,
});

// Helper function to add error
const addError = (errors: ValidationError[], field: string, message: string) => {
  errors.push({ field, message });
};

// =============================================================================
// AUTHENTICATION VALIDATION
// =============================================================================

export const validateSignUpForm = (data: SignUpFormData): ValidationResult => {
  const errors: ValidationError[] = [];

  // Email validation
  if (!data.email.trim()) {
    addError(errors, 'email', 'Email is required');
  } else if (!EMAIL_REGEX.test(data.email)) {
    addError(errors, 'email', 'Please enter a valid email address');
  }

  // Password validation
  if (!data.password) {
    addError(errors, 'password', 'Password is required');
  } else if (data.password.length < 8) {
    addError(errors, 'password', 'Password must be at least 8 characters long');
  } else if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(data.password)) {
    addError(errors, 'password', 'Password must contain at least one uppercase letter, one lowercase letter, and one number');
  }

  // Confirm password validation
  if (!data.confirmPassword) {
    addError(errors, 'confirmPassword', 'Please confirm your password');
  } else if (data.password !== data.confirmPassword) {
    addError(errors, 'confirmPassword', 'Passwords do not match');
  }

  // Name validation
  if (!data.name.trim()) {
    addError(errors, 'name', 'Name is required');
  } else if (data.name.trim().length < 2) {
    addError(errors, 'name', 'Name must be at least 2 characters long');
  }

  // Church selection validation
  if (!data.church_id) {
    addError(errors, 'church_id', 'Please select a church');
  }

  return createValidationResult(errors);
};

export const validateSignInForm = (data: SignInFormData): ValidationResult => {
  const errors: ValidationError[] = [];

  // Email validation
  if (!data.email.trim()) {
    addError(errors, 'email', 'Email is required');
  } else if (!EMAIL_REGEX.test(data.email)) {
    addError(errors, 'email', 'Please enter a valid email address');
  }

  // Password validation
  if (!data.password) {
    addError(errors, 'password', 'Password is required');
  }

  return createValidationResult(errors);
};

// =============================================================================
// PROFILE VALIDATION
// =============================================================================

export const validateProfileForm = (data: ProfileFormData): ValidationResult => {
  const errors: ValidationError[] = [];

  // Name validation
  if (!data.name.trim()) {
    addError(errors, 'name', 'Name is required');
  } else if (data.name.trim().length < 2) {
    addError(errors, 'name', 'Name must be at least 2 characters long');
  } else if (data.name.trim().length > 50) {
    addError(errors, 'name', 'Name must be less than 50 characters');
  }

  // Service validation (optional)
  if (data.service && data.service.length > 100) {
    addError(errors, 'service', 'Service description must be less than 100 characters');
  }

  return createValidationResult(errors);
};

// =============================================================================
// GROUP VALIDATION
// =============================================================================

export const validateGroupForm = (data: GroupFormData): ValidationResult => {
  const errors: ValidationError[] = [];

  // Title validation
  if (!data.title.trim()) {
    addError(errors, 'title', 'Group title is required');
  } else if (data.title.trim().length < 3) {
    addError(errors, 'title', 'Group title must be at least 3 characters long');
  } else if (data.title.trim().length > 100) {
    addError(errors, 'title', 'Group title must be less than 100 characters');
  }

  // Description validation
  if (!data.description.trim()) {
    addError(errors, 'description', 'Group description is required');
  } else if (data.description.trim().length < 10) {
    addError(errors, 'description', 'Group description must be at least 10 characters long');
  } else if (data.description.trim().length > 500) {
    addError(errors, 'description', 'Group description must be less than 500 characters');
  }

  // Meeting day validation
  const validDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  if (!data.meeting_day) {
    addError(errors, 'meeting_day', 'Meeting day is required');
  } else if (!validDays.includes(data.meeting_day)) {
    addError(errors, 'meeting_day', 'Please select a valid meeting day');
  }

  // Meeting time validation
  if (!data.meeting_time.trim()) {
    addError(errors, 'meeting_time', 'Meeting time is required');
  }

  // Location validation
  if (!data.location.trim()) {
    addError(errors, 'location', 'Meeting location is required');
  } else if (data.location.trim().length > 200) {
    addError(errors, 'location', 'Location must be less than 200 characters');
  }

  // WhatsApp link validation (optional)
  if (data.whatsapp_link && data.whatsapp_link.trim()) {
    if (!WHATSAPP_REGEX.test(data.whatsapp_link)) {
      addError(errors, 'whatsapp_link', 'Please enter a valid WhatsApp group link');
    }
  }

  // Max members validation (optional)
  if (data.max_members && data.max_members.trim()) {
    const maxMembers = parseInt(data.max_members, 10);
    if (isNaN(maxMembers) || maxMembers < 2) {
      addError(errors, 'max_members', 'Maximum members must be at least 2');
    } else if (maxMembers > 100) {
      addError(errors, 'max_members', 'Maximum members cannot exceed 100');
    }
  }

  return createValidationResult(errors);
};

// =============================================================================
// EVENT VALIDATION
// =============================================================================

export const validateEventForm = (data: EventFormData): ValidationResult => {
  const errors: ValidationError[] = [];

  // Title validation
  if (!data.title.trim()) {
    addError(errors, 'title', 'Event title is required');
  } else if (data.title.trim().length < 3) {
    addError(errors, 'title', 'Event title must be at least 3 characters long');
  } else if (data.title.trim().length > 100) {
    addError(errors, 'title', 'Event title must be less than 100 characters');
  }

  // Description validation
  if (!data.description.trim()) {
    addError(errors, 'description', 'Event description is required');
  } else if (data.description.trim().length < 10) {
    addError(errors, 'description', 'Event description must be at least 10 characters long');
  } else if (data.description.trim().length > 1000) {
    addError(errors, 'description', 'Event description must be less than 1000 characters');
  }

  // Date validation
  if (!data.date) {
    addError(errors, 'date', 'Event date is required');
  } else {
    const eventDate = new Date(data.date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    if (eventDate < today) {
      addError(errors, 'date', 'Event date cannot be in the past');
    }
  }

  // Time validation
  if (!data.time.trim()) {
    addError(errors, 'time', 'Event time is required');
  }

  // Location validation
  if (!data.location.trim()) {
    addError(errors, 'location', 'Event location is required');
  } else if (data.location.trim().length > 200) {
    addError(errors, 'location', 'Location must be less than 200 characters');
  }

  // WhatsApp link validation (optional)
  if (data.whatsapp_link && data.whatsapp_link.trim()) {
    if (!WHATSAPP_REGEX.test(data.whatsapp_link)) {
      addError(errors, 'whatsapp_link', 'Please enter a valid WhatsApp group link');
    }
  }

  // Max attendees validation (optional)
  if (data.max_attendees && data.max_attendees.trim()) {
    const maxAttendees = parseInt(data.max_attendees, 10);
    if (isNaN(maxAttendees) || maxAttendees < 1) {
      addError(errors, 'max_attendees', 'Maximum attendees must be at least 1');
    } else if (maxAttendees > 1000) {
      addError(errors, 'max_attendees', 'Maximum attendees cannot exceed 1000');
    }
  }

  return createValidationResult(errors);
};

// =============================================================================
// ONBOARDING VALIDATION
// =============================================================================

export const validateOnboardingForm = (data: OnboardingFormData): ValidationResult => {
  const errors: ValidationError[] = [];

  // Name validation
  if (!data.name.trim()) {
    addError(errors, 'name', 'Name is required');
  } else if (data.name.trim().length < 2) {
    addError(errors, 'name', 'Name must be at least 2 characters long');
  }

  // Church selection validation
  if (!data.church_id) {
    addError(errors, 'church_id', 'Please select a church');
  }

  // Interests validation (optional but should have at least one if provided)
  if (data.interests.length === 0) {
    addError(errors, 'interests', 'Please select at least one interest');
  }

  // Preferred meeting night validation
  const validNights = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday', 'Any'];
  if (!data.preferred_meeting_night) {
    addError(errors, 'preferred_meeting_night', 'Please select a preferred meeting night');
  } else if (!validNights.includes(data.preferred_meeting_night)) {
    addError(errors, 'preferred_meeting_night', 'Please select a valid meeting night');
  }

  return createValidationResult(errors);
};

// =============================================================================
// FIELD-SPECIFIC VALIDATORS
// =============================================================================

export const validateEmail = (email: string): ValidationError | null => {
  if (!email.trim()) {
    return { field: 'email', message: 'Email is required' };
  }
  if (!EMAIL_REGEX.test(email)) {
    return { field: 'email', message: 'Please enter a valid email address' };
  }
  return null;
};

export const validatePassword = (password: string): ValidationError | null => {
  if (!password) {
    return { field: 'password', message: 'Password is required' };
  }
  if (password.length < 8) {
    return { field: 'password', message: 'Password must be at least 8 characters long' };
  }
  if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(password)) {
    return { field: 'password', message: 'Password must contain at least one uppercase letter, one lowercase letter, and one number' };
  }
  return null;
};

export const validateRequired = (value: string, fieldName: string): ValidationError | null => {
  if (!value.trim()) {
    return { field: fieldName, message: `${fieldName} is required` };
  }
  return null;
};

export const validateUrl = (url: string, fieldName: string): ValidationError | null => {
  if (url && url.trim() && !URL_REGEX.test(url)) {
    return { field: fieldName, message: `Please enter a valid URL for ${fieldName}` };
  }
  return null;
};

export const validateWhatsAppLink = (link: string): ValidationError | null => {
  if (link && link.trim() && !WHATSAPP_REGEX.test(link)) {
    return { field: 'whatsapp_link', message: 'Please enter a valid WhatsApp group link' };
  }
  return null;
};