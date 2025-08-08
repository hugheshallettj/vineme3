import { supabase } from '../config/supabase';
import { SupabaseService } from './supabaseService';
import { 
  Event, 
  EventRegistration, 
  EventWithDetails,
  CreateEventPayload,
  UpdateEventPayload,
  EventRSVPPayload,
  EventFilters
} from '../types';

class EventService extends SupabaseService {
  // Get events with date-based filtering
  async getEvents(filters?: EventFilters): Promise<EventWithDetails[]> {
    try {
      return await this.withRetry(async () => {
        let query = supabase
          .from('events')
          .select(`
            *,
            creator:users!events_created_by_fkey(id, name, avatar_url)
          `);

        // Apply filters
        if (filters?.church_id) {
          query = query.eq('church_id', filters.church_id);
        }

        if (filters?.date_from) {
          query = query.gte('date', filters.date_from);
        }

        if (filters?.date_to) {
          query = query.lte('date', filters.date_to);
        } else {
          // Default to future events only
          const today = new Date().toISOString().split('T')[0];
          query = query.gte('date', today);
        }

        if (filters?.search) {
          query = query.or(`title.ilike.%${filters.search}%,description.ilike.%${filters.search}%`);
        }

        const { data, error } = await query.order('date').order('time');

        if (error) {
          throw error;
        }

        // Transform the data to include attendee count and user registration status
        const currentUser = await this.getCurrentSession();
        const userId = currentUser?.user?.id;

        const eventsWithDetails: EventWithDetails[] = await Promise.all(
          (data || []).map(async (event: any) => {
            // Get attendee count
            const { count: attendeeCount } = await supabase
              .from('event_registrations')
              .select('*', { count: 'exact', head: true })
              .eq('event_id', event.id)
              .in('status', ['interested', 'attending']);

            // Check if current user is registered
            let userRegistration: EventRegistration | undefined;

            if (userId) {
              const { data: registration } = await supabase
                .from('event_registrations')
                .select('*')
                .eq('event_id', event.id)
                .eq('user_id', userId)
                .single();

              if (registration) {
                userRegistration = registration;
              }
            }

            return {
              ...event,
              creator: event.creator,
              attendee_count: attendeeCount || 0,
              user_registration: userRegistration,
            };
          })
        );

        return eventsWithDetails;
      });
    } catch (error) {
      throw this.handleError(error);
    }
  }

  // Get events by church with date filtering
  async getEventsByChurch(churchId: string, filters?: Omit<EventFilters, 'church_id'>): Promise<EventWithDetails[]> {
    return this.getEvents({ ...filters, church_id: churchId });
  }

  // Get upcoming events (next 30 days by default)
  async getUpcomingEvents(churchId?: string, daysAhead: number = 30): Promise<EventWithDetails[]> {
    const today = new Date();
    const futureDate = new Date();
    futureDate.setDate(today.getDate() + daysAhead);

    const filters: EventFilters = {
      date_from: today.toISOString().split('T')[0],
      date_to: futureDate.toISOString().split('T')[0],
    };

    if (churchId) {
      filters.church_id = churchId;
    }

    return this.getEvents(filters);
  }

  // Get single event by ID with details
  async getEventById(eventId: string): Promise<EventWithDetails | null> {
    try {
      return await this.withRetry(async () => {
        const { data, error } = await supabase
          .from('events')
          .select(`
            *,
            creator:users!events_created_by_fkey(id, name, avatar_url)
          `)
          .eq('id', eventId)
          .single();

        if (error) {
          if (error.code === 'PGRST116') {
            return null;
          }
          throw error;
        }

        // Get attendee count
        const { count: attendeeCount } = await supabase
          .from('event_registrations')
          .select('*', { count: 'exact', head: true })
          .eq('event_id', eventId)
          .in('status', ['interested', 'attending']);

        // Check if current user is registered
        const currentUser = await this.getCurrentSession();
        const userId = currentUser?.user?.id;
        let userRegistration: EventRegistration | undefined;

        if (userId) {
          const { data: registration } = await supabase
            .from('event_registrations')
            .select('*')
            .eq('event_id', eventId)
            .eq('user_id', userId)
            .single();

          if (registration) {
            userRegistration = registration;
          }
        }

        return {
          ...data,
          creator: data.creator,
          attendee_count: attendeeCount || 0,
          user_registration: userRegistration,
        };
      });
    } catch (error) {
      throw this.handleError(error);
    }
  }

  // Create new event (admin only)
  async createEvent(eventData: CreateEventPayload): Promise<Event> {
    try {
      return await this.withRetry(async () => {
        const currentUser = await this.getCurrentSession();
        if (!currentUser?.user?.id) {
          throw new Error('User must be authenticated to create an event');
        }

        const { data, error } = await supabase
          .from('events')
          .insert({
            ...eventData,
            created_by: currentUser.user.id,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          })
          .select()
          .single();

        if (error) {
          throw error;
        }

        return data;
      });
    } catch (error) {
      throw this.handleError(error);
    }
  }

  // Update event (admin or creator only)
  async updateEvent(eventId: string, updates: UpdateEventPayload): Promise<Event> {
    try {
      return await this.withRetry(async () => {
        const { data, error } = await supabase
          .from('events')
          .update({
            ...updates,
            updated_at: new Date().toISOString(),
          })
          .eq('id', eventId)
          .select()
          .single();

        if (error) {
          throw error;
        }

        return data;
      });
    } catch (error) {
      throw this.handleError(error);
    }
  }

  // Delete event (admin or creator only)
  async deleteEvent(eventId: string): Promise<void> {
    try {
      await this.withRetry(async () => {
        // First delete all registrations
        await supabase
          .from('event_registrations')
          .delete()
          .eq('event_id', eventId);

        // Then delete the event
        const { error } = await supabase
          .from('events')
          .delete()
          .eq('id', eventId);

        if (error) {
          throw error;
        }
      });
    } catch (error) {
      throw this.handleError(error);
    }
  }

  // Register for event (RSVP)
  async registerForEvent(rsvpData: EventRSVPPayload): Promise<EventRegistration> {
    try {
      return await this.withRetry(async () => {
        // Check if user is already registered
        const { data: existingRegistration } = await supabase
          .from('event_registrations')
          .select('*')
          .eq('event_id', rsvpData.event_id)
          .eq('user_id', rsvpData.user_id)
          .single();

        if (existingRegistration) {
          // Update existing registration
          const { data, error } = await supabase
            .from('event_registrations')
            .update({
              status: rsvpData.status,
              registered_at: new Date().toISOString(),
            })
            .eq('id', existingRegistration.id)
            .select()
            .single();

          if (error) {
            throw error;
          }

          return data;
        } else {
          // Create new registration
          const { data, error } = await supabase
            .from('event_registrations')
            .insert({
              event_id: rsvpData.event_id,
              user_id: rsvpData.user_id,
              status: rsvpData.status,
              registered_at: new Date().toISOString(),
            })
            .select()
            .single();

          if (error) {
            throw error;
          }

          return data;
        }
      });
    } catch (error) {
      throw this.handleError(error);
    }
  }

  // Get user's event registrations
  async getUserEventRegistrations(userId: string): Promise<EventWithDetails[]> {
    try {
      return await this.withRetry(async () => {
        const { data, error } = await supabase
          .from('event_registrations')
          .select(`
            *,
            event:events(
              *,
              creator:users!events_created_by_fkey(id, name, avatar_url)
            )
          `)
          .eq('user_id', userId)
          .in('status', ['interested', 'attending']);

        if (error) {
          throw error;
        }

        // Transform and add attendee counts
        const eventsWithDetails: EventWithDetails[] = await Promise.all(
          (data || []).map(async (registration: any) => {
            const event = registration.event;
            
            // Get attendee count
            const { count: attendeeCount } = await supabase
              .from('event_registrations')
              .select('*', { count: 'exact', head: true })
              .eq('event_id', event.id)
              .in('status', ['interested', 'attending']);

            return {
              ...event,
              creator: event.creator,
              attendee_count: attendeeCount || 0,
              user_registration: {
                id: registration.id,
                event_id: registration.event_id,
                user_id: registration.user_id,
                status: registration.status,
                registered_at: registration.registered_at,
              },
            };
          })
        );

        return eventsWithDetails;
      });
    } catch (error) {
      throw this.handleError(error);
    }
  }

  // Get event attendees
  async getEventAttendees(eventId: string): Promise<EventRegistration[]> {
    try {
      return await this.withRetry(async () => {
        const { data, error } = await supabase
          .from('event_registrations')
          .select(`
            *,
            user:users(id, name, email, avatar_url)
          `)
          .eq('event_id', eventId)
          .in('status', ['interested', 'attending'])
          .order('registered_at');

        if (error) {
          throw error;
        }

        return data || [];
      });
    } catch (error) {
      throw this.handleError(error);
    }
  }

  // Unregister from event
  async unregisterFromEvent(eventId: string, userId: string): Promise<void> {
    try {
      await this.withRetry(async () => {
        const { error } = await supabase
          .from('event_registrations')
          .delete()
          .eq('event_id', eventId)
          .eq('user_id', userId);

        if (error) {
          throw error;
        }
      });
    } catch (error) {
      throw this.handleError(error);
    }
  }

  // Get events by date range
  async getEventsByDateRange(
    startDate: string, 
    endDate: string, 
    churchId?: string
  ): Promise<EventWithDetails[]> {
    const filters: EventFilters = {
      date_from: startDate,
      date_to: endDate,
    };

    if (churchId) {
      filters.church_id = churchId;
    }

    return this.getEvents(filters);
  }

  // Get events for today
  async getTodaysEvents(churchId?: string): Promise<EventWithDetails[]> {
    const today = new Date().toISOString().split('T')[0];
    return this.getEventsByDateRange(today, today, churchId);
  }

  // Get events for this week
  async getThisWeeksEvents(churchId?: string): Promise<EventWithDetails[]> {
    const today = new Date();
    const startOfWeek = new Date(today);
    startOfWeek.setDate(today.getDate() - today.getDay());
    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(startOfWeek.getDate() + 6);

    return this.getEventsByDateRange(
      startOfWeek.toISOString().split('T')[0],
      endOfWeek.toISOString().split('T')[0],
      churchId
    );
  }

  // Get events for this month
  async getThisMonthsEvents(churchId?: string): Promise<EventWithDetails[]> {
    const today = new Date();
    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    const endOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0);

    return this.getEventsByDateRange(
      startOfMonth.toISOString().split('T')[0],
      endOfMonth.toISOString().split('T')[0],
      churchId
    );
  }
}

// Export singleton instance
export const eventService = new EventService();