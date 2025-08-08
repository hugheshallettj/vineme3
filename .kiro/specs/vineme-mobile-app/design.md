# Design Document

## Overview

Vineme is a cross-platform mobile application built with Expo (managed workflow), TypeScript, and Expo Router, integrating with an existing Supabase database. The app follows a modern React Native architecture with clear separation of concerns, utilizing React Query for server state management and Zustand for client-side UI state. The design emphasizes maintainability, scalability, and a consistent user experience across iOS and Android platforms.

## Architecture

### High-Level Architecture

```mermaid
graph TB
    A[Mobile App - Expo/React Native] --> B[Supabase Backend]
    A --> C[Local Storage - AsyncStorage]
    
    subgraph "Mobile App Layers"
        D[Presentation Layer - Screens/Components]
        E[State Management - React Query + Zustand]
        F[Services Layer - API Calls]
        G[Types/Models - TypeScript Interfaces]
    end
    
    D --> E
    E --> F
    F --> B
    G --> D
    G --> E
    G --> F
```

### Technology Stack

- **Framework**: Expo (managed workflow) with TypeScript
- **Navigation**: Expo Router (file-based routing)
- **State Management**: 
  - React Query (TanStack Query) for server state
  - Zustand for client-side UI state
- **Backend**: Supabase (existing database)
- **Authentication**: Supabase Auth
- **Styling**: React Native StyleSheet with consistent design tokens
- **Development Tools**: ESLint, Prettier, absolute imports

### Project Structure

```
src/
├── app/                    # Expo Router screens
│   ├── (auth)/            # Authentication screens
│   ├── (tabs)/            # Main tab navigation
│   └── _layout.tsx        # Root layout
├── components/            # Reusable UI components
├── services/             # API service layer
├── stores/               # Zustand stores
├── types/                # TypeScript type definitions
├── utils/                # Utility functions
└── constants/            # App constants and config
```

## Components and Interfaces

### Authentication System

**Components:**
- `SignInScreen`: Email/password authentication
- `SignUpScreen`: User registration
- `OnboardingFlow`: Multi-step onboarding process
- `AuthProvider`: Context provider for authentication state

**Key Interfaces:**
```typescript
interface User {
  id: string;
  name: string;
  email: string;
  church_id: string | null;
  avatar_url: string | null;
  service_id: string | null;
  roles: string[];
  created_at: string;
}

interface OnboardingData {
  name: string;
  church_id: string;
  interests: string[];
  preferred_meeting_night: string;
}
```

### Navigation Structure

**Tab Navigation:**
- Home: Dashboard with recent activity and quick actions
- Groups: Browse and manage Bible study groups
- Events: View and register for church events
- Profile: User profile and settings

**Screen Hierarchy:**
```
(tabs)/
├── home/
│   └── index.tsx
├── groups/
│   ├── index.tsx          # Groups list
│   └── [id].tsx           # Group details
├── events/
│   ├── index.tsx          # Events list
│   └── [id].tsx           # Event details
└── profile/
    └── index.tsx
```

### Data Management Layer

**Services Architecture:**
- `authService.ts`: Authentication operations
- `userService.ts`: User profile management
- `groupService.ts`: Group-related operations
- `eventService.ts`: Event management
- `friendshipService.ts`: Social connections

**React Query Integration:**
```typescript
// Example query hook structure
const useGroups = (churchId: string) => {
  return useQuery({
    queryKey: ['groups', churchId],
    queryFn: () => groupService.getGroupsByChurch(churchId),
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};
```

**Zustand Store Structure:**
```typescript
interface AppStore {
  // UI State
  isOnboardingComplete: boolean;
  selectedChurch: Church | null;
  
  // Actions
  setOnboardingComplete: (complete: boolean) => void;
  setSelectedChurch: (church: Church) => void;
}
```

## Data Models

### Core Entity Models

**User Model:**
```typescript
interface User {
  id: string;
  name: string;
  email: string;
  church_id: string | null;
  avatar_url: string | null;
  service_id: string | null;
  roles: ('user' | 'church_admin' | 'superadmin')[];
  created_at: string;
}
```

**Group Model:**
```typescript
interface Group {
  id: string;
  title: string;
  description: string;
  meeting_day: string;
  meeting_time: string;
  location: Location;
  whatsapp_link: string | null;
  image_url: string | null;
  service_id: string;
  church_id: string[];
  status: 'pending' | 'approved' | 'denied' | 'closed';
  created_at: string;
}
```

**Event Model:**
```typescript
interface Event {
  id: string;
  title: string;
  description: string;
  church_id: string | null;
  host_id: string;
  category: string;
  start_date: string;
  end_date: string | null;
  recurrence_pattern: string | null;
  location: Location;
  image_url: string | null;
  price: number | null;
  whatsapp_link: string | null;
  is_recurring: boolean;
  requires_ticket: boolean;
  multi_day: boolean;
  is_public: boolean;
  created_at: string;
}
```

**Location Model:**
```typescript
interface Location {
  address?: string;
  city?: string;
  state?: string;
  coordinates?: {
    latitude: number;
    longitude: number;
  };
}
```

### Relationship Models

**Group Membership:**
```typescript
interface GroupMembership {
  id: string;
  group_id: string;
  user_id: string;
  role: 'member' | 'leader';
  created_at: string;
}
```

**Friendship:**
```typescript
interface Friendship {
  id: string;
  user_id: string;
  friend_id: string;
  status: 'pending' | 'accepted' | 'rejected';
  created_at: string;
  updated_at: string;
}
```

## Error Handling

### Error Handling Strategy

**Service Layer Error Handling:**
- Standardized error response format
- Network error detection and retry logic
- Supabase-specific error mapping
- User-friendly error messages

**Error Types:**
```typescript
interface AppError {
  code: string;
  message: string;
  details?: any;
}

enum ErrorCodes {
  NETWORK_ERROR = 'NETWORK_ERROR',
  AUTH_ERROR = 'AUTH_ERROR',
  VALIDATION_ERROR = 'VALIDATION_ERROR',
  PERMISSION_ERROR = 'PERMISSION_ERROR',
}
```

**Error Boundaries:**
- Global error boundary for unhandled errors
- Screen-level error boundaries for graceful degradation
- Toast notifications for user feedback

**Offline Handling:**
- React Query cache for offline data access
- Queue failed mutations for retry when online
- Network status detection and user feedback

## Testing Strategy

### Testing Approach

**Unit Testing:**
- Service layer functions
- Utility functions
- Custom hooks
- Component logic

**Integration Testing:**
- Authentication flow
- Data fetching and caching
- Navigation between screens
- Form submissions

**E2E Testing:**
- Critical user journeys (sign-up, onboarding, group joining)
- Cross-platform compatibility testing
- Performance testing on different devices

**Testing Tools:**
- Jest for unit testing
- React Native Testing Library for component testing
- Detox for E2E testing (optional)

### Quality Assurance

**Code Quality:**
- TypeScript strict mode
- ESLint with React Native rules
- Prettier for code formatting
- Husky for pre-commit hooks

**Performance Monitoring:**
- React Query DevTools for development
- Performance metrics tracking
- Memory usage monitoring
- Bundle size optimization

## Security Considerations

### Authentication Security

- Supabase Auth handles secure token management
- Automatic token refresh
- Secure storage of authentication tokens
- Row Level Security (RLS) policies enforcement

### Data Protection

- Input validation on all user inputs
- Sanitization of user-generated content
- Secure API communication (HTTPS)
- Minimal data exposure in client-side storage

### Privacy

- User consent for data collection
- Secure handling of personal information
- Church-specific data isolation
- GDPR compliance considerations

## Performance Optimization

### Data Loading

- React Query caching strategy
- Pagination for large lists
- Image lazy loading and caching
- Background data synchronization

### UI Performance

- FlatList for large data sets
- Image optimization and compression
- Minimal re-renders through proper state management
- Code splitting where applicable

### Bundle Optimization

- Tree shaking for unused code
- Asset optimization
- Platform-specific code splitting
- Expo Updates for over-the-air updates