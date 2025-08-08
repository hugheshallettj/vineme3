// Core type definitions for VineMe app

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