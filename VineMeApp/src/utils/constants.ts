// =============================================================================
// APP CONSTANTS
// =============================================================================

// Meeting days
export const MEETING_DAYS = [
  'Monday',
  'Tuesday', 
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
] as const;

export const MEETING_DAYS_WITH_ANY = [
  ...MEETING_DAYS,
  'Any',
] as const;

// User roles
export const USER_ROLES = {
  MEMBER: 'member',
  LEADER: 'leader', 
  ADMIN: 'admin',
} as const;

// Group statuses
export const GROUP_STATUSES = {
  ACTIVE: 'active',
  PENDING: 'pending',
  INACTIVE: 'inactive',
} as const;

// Membership statuses
export const MEMBERSHIP_STATUSES = {
  PENDING: 'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected',
} as const;

// Friendship statuses
export const FRIENDSHIP_STATUSES = {
  PENDING: 'pending',
  ACCEPTED: 'accepted',
  REJECTED: 'rejected',
} as const;

// Event registration statuses
export const EVENT_REGISTRATION_STATUSES = {
  INTERESTED: 'interested',
  ATTENDING: 'attending',
  NOT_ATTENDING: 'not_attending',
} as const;

// Loading states
export const LOADING_STATES = {
  IDLE: 'idle',
  LOADING: 'loading',
  SUCCESS: 'success',
  ERROR: 'error',
} as const;

// Notification types
export const NOTIFICATION_TYPES = {
  FRIEND_REQUEST: 'friend_request',
  GROUP_INVITATION: 'group_invitation',
  EVENT_REMINDER: 'event_reminder',
  GENERAL: 'general',
} as const;

// Common interests for onboarding
export const COMMON_INTERESTS = [
  'Bible Study',
  'Prayer',
  'Worship',
  'Community Service',
  'Youth Ministry',
  'Women\'s Ministry',
  'Men\'s Ministry',
  'Couples Ministry',
  'Singles Ministry',
  'Children\'s Ministry',
  'Music Ministry',
  'Outreach',
  'Discipleship',
  'Fellowship',
  'Small Groups',
] as const;

// Time slots for meetings
export const COMMON_TIME_SLOTS = [
  '6:00 AM',
  '7:00 AM',
  '8:00 AM',
  '9:00 AM',
  '10:00 AM',
  '11:00 AM',
  '12:00 PM',
  '1:00 PM',
  '2:00 PM',
  '3:00 PM',
  '4:00 PM',
  '5:00 PM',
  '6:00 PM',
  '7:00 PM',
  '8:00 PM',
  '9:00 PM',
] as const;

// Error messages
export const ERROR_MESSAGES = {
  NETWORK_ERROR: 'Network error. Please check your connection and try again.',
  UNAUTHORIZED: 'You are not authorized to perform this action.',
  NOT_FOUND: 'The requested resource was not found.',
  SERVER_ERROR: 'Server error. Please try again later.',
  VALIDATION_ERROR: 'Please check your input and try again.',
  UNKNOWN_ERROR: 'An unexpected error occurred. Please try again.',
} as const;

// Success messages
export const SUCCESS_MESSAGES = {
  PROFILE_UPDATED: 'Profile updated successfully!',
  GROUP_JOINED: 'Successfully joined the group!',
  EVENT_REGISTERED: 'Successfully registered for the event!',
  FRIEND_REQUEST_SENT: 'Friend request sent!',
  FRIEND_REQUEST_ACCEPTED: 'Friend request accepted!',
  GROUP_CREATED: 'Group created successfully!',
  EVENT_CREATED: 'Event created successfully!',
} as const;

// Pagination defaults
export const PAGINATION_DEFAULTS = {
  PAGE_SIZE: 20,
  INITIAL_PAGE: 1,
} as const;

// Cache durations (in milliseconds)
export const CACHE_DURATIONS = {
  SHORT: 5 * 60 * 1000, // 5 minutes
  MEDIUM: 30 * 60 * 1000, // 30 minutes
  LONG: 2 * 60 * 60 * 1000, // 2 hours
} as const;

// Storage keys
export const STORAGE_KEYS = {
  USER_TOKEN: '@vineme/user_token',
  USER_DATA: '@vineme/user_data',
  ONBOARDING_COMPLETED: '@vineme/onboarding_completed',
  CACHED_GROUPS: '@vineme/cached_groups',
  CACHED_EVENTS: '@vineme/cached_events',
  SYNC_QUEUE: '@vineme/sync_queue',
  LAST_SYNC: '@vineme/last_sync',
} as const;

// API endpoints (relative to base URL)
export const API_ENDPOINTS = {
  // Auth
  SIGN_UP: '/auth/signup',
  SIGN_IN: '/auth/signin',
  SIGN_OUT: '/auth/signout',
  REFRESH_TOKEN: '/auth/refresh',
  
  // Users
  USERS: '/users',
  USER_PROFILE: '/users/profile',
  
  // Churches
  CHURCHES: '/churches',
  
  // Groups
  GROUPS: '/groups',
  GROUP_MEMBERSHIPS: '/group-memberships',
  JOIN_GROUP: '/groups/join',
  
  // Events
  EVENTS: '/events',
  EVENT_REGISTRATIONS: '/event-registrations',
  
  // Friendships
  FRIENDSHIPS: '/friendships',
  FRIEND_REQUESTS: '/friend-requests',
} as const;

// Regular expressions
export const REGEX_PATTERNS = {
  EMAIL: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  URL: /^https?:\/\/.+/,
  WHATSAPP: /^https:\/\/chat\.whatsapp\.com\/.+/,
  PHONE: /^\+?[\d\s\-\(\)]+$/,
} as const;

// Image dimensions and constraints
export const IMAGE_CONSTRAINTS = {
  AVATAR: {
    MAX_SIZE: 5 * 1024 * 1024, // 5MB
    MAX_WIDTH: 400,
    MAX_HEIGHT: 400,
    QUALITY: 0.8,
  },
  EVENT: {
    MAX_SIZE: 10 * 1024 * 1024, // 10MB
    MAX_WIDTH: 800,
    MAX_HEIGHT: 600,
    QUALITY: 0.8,
  },
} as const;