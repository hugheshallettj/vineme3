import type { NavigatorScreenParams } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';

// Auth Stack Types
export type AuthStackParamList = {
  SignIn: undefined;
  SignUp: undefined;
};

// Onboarding Stack Types
export type OnboardingStackParamList = {
  Welcome: undefined;
  ChurchSelection: undefined;
  InterestsSelection: { onboardingData?: any };
  Preferences: { onboardingData?: any };
};

// Groups Stack Types
export type GroupsStackParamList = {
  GroupsList: undefined;
  GroupDetail: { groupId: string };
  GroupManagement: { groupId: string };
};

// Events Stack Types
export type EventsStackParamList = {
  EventsList: undefined;
  EventDetail: { eventId: string };
};

// Profile Stack Types
export type ProfileStackParamList = {
  ProfileMain: undefined;
  ProfileEdit: undefined;
};

// Main Tab Types
export type MainTabParamList = {
  Groups: NavigatorScreenParams<GroupsStackParamList>;
  Events: NavigatorScreenParams<EventsStackParamList>;
  Social: undefined;
  Profile: NavigatorScreenParams<ProfileStackParamList>;
};

// Root Stack Types
export type RootStackParamList = {
  Auth: NavigatorScreenParams<AuthStackParamList>;
  Onboarding: NavigatorScreenParams<OnboardingStackParamList>;
  Main: NavigatorScreenParams<MainTabParamList>;
};

// Screen Props Types
export type AuthStackScreenProps<T extends keyof AuthStackParamList> = 
  NativeStackScreenProps<AuthStackParamList, T>;

export type OnboardingStackScreenProps<T extends keyof OnboardingStackParamList> = 
  NativeStackScreenProps<OnboardingStackParamList, T>;

export type GroupsStackScreenProps<T extends keyof GroupsStackParamList> = 
  NativeStackScreenProps<GroupsStackParamList, T>;

export type EventsStackScreenProps<T extends keyof EventsStackParamList> = 
  NativeStackScreenProps<EventsStackParamList, T>;

export type ProfileStackScreenProps<T extends keyof ProfileStackParamList> = 
  NativeStackScreenProps<ProfileStackParamList, T>;

export type MainTabScreenProps<T extends keyof MainTabParamList> = 
  BottomTabScreenProps<MainTabParamList, T>;

export type RootStackScreenProps<T extends keyof RootStackParamList> = 
  NativeStackScreenProps<RootStackParamList, T>;

// Navigation Props
declare global {
  namespace ReactNavigation {
    interface RootParamList extends RootStackParamList {}
  }
}