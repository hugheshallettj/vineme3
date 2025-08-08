// Core type definitions for VineMe app

// =============================================================================
// CORE DATA MODELS
// =============================================================================

// User types
export interface User {
  id: string;
  email: string;
  name: string;
  church_id: string;
  service?: string;
  avatar_url?: string;
  role: 'member' | 'leader' | 'admin';
  created_at: string;
  updated_at: string;
}

// Church types
export interface Church {
  id: string;
  name: string;
  address?: string;
  website?: string;
  created_at: string;
}

// Group types
export interface Group {
  id: string;
  title: string;
  description: string;
  church_id: string;
  leader_id: string;
  meeting_day: string;
  meeting_time: string;
  location: string;
  whatsapp_link?: string;
  max_members?: number;
  status: 'active' | 'pending' | 'inactive';
  created_at: string;
  updated_at?: string;
}

// Group membership types
export interface GroupMembership {
  id: string;
  group_id: string;
  user_id: string;
  status: 'pending' | 'approved' | 'rejected';
  role: 'member' | 'leader';
  joined_at: string;
}

// Event types
export interface Event {
  id: string;
  title: string;
  description: string;
  church_id: string;
  date: string;
  time: string;
  location: string;
  image_url?: string;
  whatsapp_link?: string;
  max_attendees?: number;
  created_by: string;
  created_at: string;
  updated_at?: string;
}

// Event registration types
export interface EventRegistration {
  id: string;
  event_id: string;
  user_id: string;
  status: 'interested' | 'attending' | 'not_attending';
  registered_at: string;
}

// Friendship types
export interface Friendship {
  id: string;
  requester_id: string;
  addressee_id: string;
  status: 'pending' | 'accepted' | 'rejected';
  created_at: string;
  updated_at: string;
}

// =============================================================================
// API REQUEST PAYLOADS
// =============================================================================

// Authentication payloads
export interface SignUpPayload {
  email: string;
  password: string;
  name: string;
  church_id: string;
}

export interface SignInPayload {
  email: string;
  password: string;
}

export interface UpdateProfilePayload {
  name?: string;
  service?: string;
  avatar_url?: string;
}

// Group payloads
export interface CreateGroupPayload {
  title: string;
  description: string;
  church_id: string;
  meeting_day: string;
  meeting_time: string;
  location: string;
  whatsapp_link?: string;
  max_members?: number;
}

export interface UpdateGroupPayload {
  title?: string;
  description?: string;
  meeting_day?: string;
  meeting_time?: string;
  location?: string;
  whatsapp_link?: string;
  max_members?: number;
  status?: 'active' | 'pending' | 'inactive';
}

export interface JoinGroupPayload {
  group_id: string;
  user_id: string;
}

// Event payloads
export interface CreateEventPayload {
  title: string;
  description: string;
  church_id: string;
  date: string;
  time: string;
  location: string;
  image_url?: string;
  whatsapp_link?: string;
  max_attendees?: number;
}

export interface UpdateEventPayload {
  title?: string;
  description?: string;
  date?: string;
  time?: string;
  location?: string;
  image_url?: string;
  whatsapp_link?: string;
  max_attendees?: number;
}

export interface EventRSVPPayload {
  event_id: string;
  user_id: string;
  status: 'interested' | 'attending' | 'not_attending';
}

// Friendship payloads
export interface SendFriendRequestPayload {
  addressee_id: string;
}

export interface RespondToFriendRequestPayload {
  friendship_id: string;
  status: 'accepted' | 'rejected';
}

// =============================================================================
// API RESPONSE TYPES
// =============================================================================

// Generic API response wrapper
export interface ApiResponse<T> {
  data: T;
  error?: string;
  message?: string;
}

// Paginated response
export interface PaginatedResponse<T> {
  data: T[];
  count: number;
  page: number;
  limit: number;
  total_pages: number;
}

// Authentication responses
export interface AuthResponse {
  user: User;
  session: {
    access_token: string;
    refresh_token: string;
    expires_at: number;
  };
}

// Group responses with additional data
export interface GroupWithDetails extends Group {
  leader: Pick<User, 'id' | 'name' | 'avatar_url'>;
  member_count: number;
  is_member: boolean;
  membership_status?: 'pending' | 'approved' | 'rejected';
}

export interface GroupMembershipWithUser extends GroupMembership {
  user: Pick<User, 'id' | 'name' | 'email' | 'avatar_url'>;
}

// Event responses with additional data
export interface EventWithDetails extends Event {
  creator: Pick<User, 'id' | 'name' | 'avatar_url'>;
  attendee_count: number;
  user_registration?: EventRegistration;
}

// Friendship responses with user data
export interface FriendshipWithUser extends Friendship {
  requester: Pick<User, 'id' | 'name' | 'avatar_url'>;
  addressee: Pick<User, 'id' | 'name' | 'avatar_url'>;
}

export interface FriendWithStatus {
  user: Pick<User, 'id' | 'name' | 'email' | 'avatar_url' | 'church_id'>;
  friendship_status: 'accepted' | 'pending' | 'none';
  friendship_id?: string;
}

// =============================================================================
// FORM VALIDATION SCHEMAS
// =============================================================================

// Validation error type
export interface ValidationError {
  field: string;
  message: string;
}

// Form validation results
export interface ValidationResult {
  isValid: boolean;
  errors: ValidationError[];
}

// Authentication form validation
export interface SignUpFormData {
  email: string;
  password: string;
  confirmPassword: string;
  name: string;
  church_id: string;
}

export interface SignInFormData {
  email: string;
  password: string;
}

// Profile form validation
export interface ProfileFormData {
  name: string;
  service: string;
}

// Group form validation
export interface GroupFormData {
  title: string;
  description: string;
  meeting_day: string;
  meeting_time: string;
  location: string;
  whatsapp_link: string;
  max_members: string;
}

// Event form validation
export interface EventFormData {
  title: string;
  description: string;
  date: string;
  time: string;
  location: string;
  whatsapp_link: string;
  max_attendees: string;
}

// Onboarding form data
export interface OnboardingFormData {
  name: string;
  church_id: string;
  interests: string[];
  preferred_meeting_night: string;
}

// =============================================================================
// UTILITY TYPES
// =============================================================================

// Common status types
export type LoadingState = 'idle' | 'loading' | 'success' | 'error';

// Network status
export interface NetworkStatus {
  isConnected: boolean;
  isInternetReachable: boolean;
}

// Offline sync queue item
export interface SyncQueueItem {
  id: string;
  action: 'create' | 'update' | 'delete';
  table: string;
  data: any;
  timestamp: number;
}

// Search and filter types
export interface GroupFilters {
  church_id?: string;
  meeting_day?: string;
  status?: 'active' | 'pending' | 'inactive';
  search?: string;
}

export interface EventFilters {
  church_id?: string;
  date_from?: string;
  date_to?: string;
  search?: string;
}

// Notification types
export interface AppNotification {
  id: string;
  type: 'friend_request' | 'group_invitation' | 'event_reminder' | 'general';
  title: string;
  message: string;
  data?: any;
  read: boolean;
  created_at: string;
}

// =============================================================================
// HELPER TYPES
// =============================================================================

// Extract specific fields from a type
export type PickFields<T, K extends keyof T> = Pick<T, K>;

// Make specific fields optional
export type PartialFields<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>;

// Make specific fields required
export type RequiredFields<T, K extends keyof T> = T & Required<Pick<T, K>>;

// Database entity with timestamps
export interface TimestampedEntity {
  created_at: string;
  updated_at?: string;
}

// Entity with ID
export interface IdentifiableEntity {
  id: string;
}

// Base database entity
export interface BaseEntity extends IdentifiableEntity, TimestampedEntity {}

// Supabase auth user type
export interface SupabaseUser {
  id: string;
  email: string;
  email_confirmed_at?: string;
  phone?: string;
  created_at: string;
  updated_at: string;
  last_sign_in_at?: string;
  app_metadata: Record<string, any>;
  user_metadata: Record<string, any>;
}

// App state types
export interface AppState {
  auth: AuthState;
  groups: GroupsState;
  events: EventsState;
  social: SocialState;
  ui: UIState;
  offline: OfflineState;
}

export interface AuthState {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  isOnboarded: boolean;
  error: string | null;
}

export interface GroupsState {
  available: Group[];
  joined: Group[];
  loading: LoadingState;
  error: string | null;
  filters: GroupFilters;
}

export interface EventsState {
  upcoming: Event[];
  registered: Event[];
  loading: LoadingState;
  error: string | null;
  filters: EventFilters;
}

export interface SocialState {
  friends: User[];
  pendingRequests: FriendshipWithUser[];
  sentRequests: FriendshipWithUser[];
  loading: LoadingState;
  error: string | null;
}

export interface UIState {
  activeTab: string;
  notifications: AppNotification[];
  isOfflineModalVisible: boolean;
  theme: 'light' | 'dark';
}

export interface OfflineState {
  isConnected: boolean;
  syncQueue: SyncQueueItem[];
  lastSyncTime: string | null;
}

// Navigation types
export type RootStackParamList = {
  Auth: undefined;
  Onboarding: undefined;
  Main: undefined;
};

export type AuthStackParamList = {
  SignIn: undefined;
  SignUp: undefined;
};

export type OnboardingStackParamList = {
  Welcome: undefined;
  ChurchSelection: undefined;
  InterestsSelection: undefined;
};

export type MainTabParamList = {
  Groups: undefined;
  Events: undefined;
  Social: undefined;
  Profile: undefined;
};