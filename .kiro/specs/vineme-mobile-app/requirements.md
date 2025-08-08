# Requirements Document

## Introduction

VineMe is a cross-platform mobile application designed to help church members connect and get involved in Bible study groups. The app serves as a bridge between church attendees and small group communities, facilitating meaningful connections through an intuitive mobile experience. The application will integrate with an existing Supabase database and provide core functionality for user authentication, onboarding, group discovery, event management, social connections, and role-based tools for leaders and administrators.

## Requirements

### Requirement 1 – Authentication & Onboarding (Core MVP)

**User Story:**  
As a new church member, I want to create an account and complete an onboarding process, so that I can be matched with appropriate Bible study groups and church activities.

#### Acceptance Criteria

1. WHEN a user opens the app for the first time THEN the system SHALL display sign-up/sign-in options
2. WHEN a user provides valid email and password THEN the system SHALL create an account via Supabase Auth
3. WHEN sign-up is successful THEN the system SHALL redirect to onboarding flow
4. WHEN onboarding is completed THEN the system SHALL store name and church_id in the users table
5. WHEN onboarding is in progress THEN the system SHALL capture interests and preferred meeting night (stored client-side)
6. WHEN a user has not completed onboarding THEN the system SHALL prevent access to the main app

### Requirement 2 – Group Discovery & Joining (Core MVP)

**User Story:**  
As a church member, I want to browse and join Bible study groups, so that I can find groups matching my interests and schedule.

#### Acceptance Criteria

1. WHEN a user navigates to the Groups tab THEN the system SHALL display available groups from the user's church
2. WHEN displaying group cards THEN the system SHALL show title, description, meeting day/time, and location
3. WHEN a user selects a group THEN the system SHALL display full group information including WhatsApp link if present
4. WHEN a user wants to join a group THEN the system SHALL allow them to request membership
5. IF a WhatsApp link is available THEN the system SHALL allow users to join it directly

### Requirement 3 – Events (Core MVP, without Ticketing)

**User Story:**  
As a church member, I want to view and register interest in events, so that I can participate in church activities.

#### Acceptance Criteria

1. WHEN a user navigates to the Events tab THEN the system SHALL display upcoming events with title, description, date, time, location, and image
2. WHEN a user selects an event THEN the system SHALL display all event information and optional WhatsApp link
3. WHEN a user wants to participate THEN the system SHALL allow them to mark interest or RSVP (no ticketing/QR codes in MVP)
4. IF a WhatsApp link is available THEN the system SHALL allow users to join it directly

### Requirement 4 – Friend Requests & Social Connections (Core MVP)

**User Story:**  
As a church member, I want to connect with others, so that I can build relationships within the church.

#### Acceptance Criteria

1. WHEN a user wants to connect with another member THEN the system SHALL allow them to send friend requests
2. WHEN a friend request is sent THEN the system SHALL store it in friendships table with status "pending"
3. WHEN a user receives a friend request THEN the system SHALL allow them to accept or reject it
4. WHEN a friend request is accepted THEN the system SHALL update the friendship status to "accepted"
5. WHEN a user views their friends list THEN the system SHALL show only accepted friendships

### Requirement 5 – Profile Management (Core MVP)

**User Story:**  
As a church member, I want to manage my profile, so that my details are accurate and reflect my church involvement.

#### Acceptance Criteria

1. WHEN a user navigates to the Profile tab THEN the system SHALL display current user details (name, email, church, service, avatar)
2. WHEN a user wants to edit their profile THEN the system SHALL allow them to modify their information
3. WHEN profile changes are saved THEN the system SHALL update the users table
4. WHEN a user wants to sign out THEN the system SHALL provide a sign out option

### Requirement 6 – Group Leader Tools (Core MVP)

**User Story:**  
As a group leader, I want to manage my group members, so that I can coordinate participation and communication.

#### Acceptance Criteria

1. WHEN a group leader views their group THEN the system SHALL display additional management options
2. WHEN a leader wants to see members THEN the system SHALL display member list with roles
3. WHEN someone requests to join the group THEN the system SHALL notify the leader
4. WHEN a leader reviews join requests THEN the system SHALL allow them to approve or reject membership requests and update group_memberships table
5. WHEN a leader wants to invite others THEN the system SHALL allow them to generate group referral links

### Requirement 7 – Church Admin Tools (Core MVP)

**User Story:**  
As a church administrator, I want to manage groups and events, so that I can oversee church activities.

#### Acceptance Criteria

1. WHEN a user has admin role THEN the system SHALL unlock administrative tools
2. WHEN an admin reviews pending groups THEN the system SHALL allow them to approve or reject groups
3. WHEN an admin manages events THEN the system SHALL allow them to create, edit, and delete events (no ticketing for MVP)
4. WHEN an admin wants to modify groups THEN the system SHALL allow them to edit group details

### Requirement 8 – Cross-Platform Performance & Reliability (Core MVP)

**User Story:**  
As a user, I want the app to work seamlessly across devices, so that I can access information wherever I am.

#### Acceptance Criteria

1. WHEN the app is used on iOS or Android THEN the system SHALL function consistently across both platforms
2. WHEN the app is used on different devices THEN the system SHALL provide consistent UI/UX experience
3. WHEN network connectivity is limited THEN the system SHALL cache data for offline access
4. WHEN network conditions are poor THEN the system SHALL handle connectivity issues gracefully
5. WHEN connectivity is restored THEN the system SHALL sync changes with Supabase

## Out of Scope for MVP (Optional Future Features)
- Ticketed events and QR code check-ins
- Advanced analytics for admins
- Push notifications (basic in-app notifications only for MVP)
- Deep linking into WhatsApp or external apps beyond standard linking