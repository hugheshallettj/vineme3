import { supabase } from '../config/supabase';
import { PostgrestError, AuthError } from '@supabase/supabase-js';

// Error types for better error handling
export interface ServiceError {
  message: string;
  code?: string;
  details?: any;
  isNetworkError?: boolean;
  isAuthError?: boolean;
  isValidationError?: boolean;
}

// Base service class with common error handling
export class SupabaseService {
  protected handleError(error: any): ServiceError {
    // Handle Supabase Auth errors
    if (error instanceof AuthError || error?.name === 'AuthError') {
      return {
        message: this.getAuthErrorMessage(error),
        code: error.status?.toString() || 'AUTH_ERROR',
        details: error,
        isAuthError: true,
      };
    }

    // Handle Supabase Postgrest errors
    if (error?.code && error?.message) {
      const postgrestError = error as PostgrestError;
      return {
        message: this.getPostgrestErrorMessage(postgrestError),
        code: postgrestError.code,
        details: postgrestError.details,
        isValidationError: this.isValidationError(postgrestError.code),
      };
    }

    // Handle network errors
    if (error?.name === 'TypeError' && error?.message?.includes('fetch')) {
      return {
        message: 'Network connection error. Please check your internet connection.',
        code: 'NETWORK_ERROR',
        details: error,
        isNetworkError: true,
      };
    }

    // Handle generic errors
    return {
      message: error?.message || 'An unexpected error occurred',
      code: 'UNKNOWN_ERROR',
      details: error,
    };
  }

  private getAuthErrorMessage(error: AuthError): string {
    switch (error.message) {
      case 'Invalid login credentials':
        return 'Invalid email or password. Please try again.';
      case 'Email not confirmed':
        return 'Please check your email and click the confirmation link.';
      case 'User already registered':
        return 'An account with this email already exists.';
      case 'Password should be at least 6 characters':
        return 'Password must be at least 6 characters long.';
      default:
        return error.message || 'Authentication error occurred';
    }
  }

  private getPostgrestErrorMessage(error: PostgrestError): string {
    switch (error.code) {
      case '23505': // unique_violation
        return 'This record already exists.';
      case '23503': // foreign_key_violation
        return 'Referenced record does not exist.';
      case '23502': // not_null_violation
        return 'Required field is missing.';
      case '42501': // insufficient_privilege
        return 'You do not have permission to perform this action.';
      default:
        return error.message || 'Database error occurred';
    }
  }

  private isValidationError(code: string): boolean {
    const validationCodes = ['23505', '23503', '23502', '23514'];
    return validationCodes.includes(code);
  }

  // Retry mechanism for network errors
  protected async withRetry<T>(
    operation: () => Promise<T>,
    maxRetries: number = 3,
    delay: number = 1000
  ): Promise<T> {
    let lastError: any;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        return await operation();
      } catch (error) {
        lastError = error;
        const serviceError = this.handleError(error);

        // Don't retry auth errors or validation errors
        if (serviceError.isAuthError || serviceError.isValidationError) {
          throw serviceError;
        }

        // Don't retry on last attempt
        if (attempt === maxRetries) {
          throw serviceError;
        }

        // Only retry network errors
        if (serviceError.isNetworkError) {
          await this.sleep(delay * attempt);
          continue;
        }

        // Don't retry other types of errors
        throw serviceError;
      }
    }

    throw this.handleError(lastError);
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // Health check method
  async healthCheck(): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('users')
        .select('id')
        .limit(1);

      if (error) {
        console.warn('Supabase health check failed:', error);
        return false;
      }

      return true;
    } catch (error) {
      console.warn('Supabase health check failed:', error);
      return false;
    }
  }

  // Get current user session
  async getCurrentSession() {
    try {
      const { data: { session }, error } = await supabase.auth.getSession();
      
      if (error) {
        throw this.handleError(error);
      }

      return session;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  // Sign out user
  async signOut(): Promise<void> {
    try {
      const { error } = await supabase.auth.signOut();
      
      if (error) {
        throw this.handleError(error);
      }
    } catch (error) {
      throw this.handleError(error);
    }
  }
}

// Export singleton instance
export const supabaseService = new SupabaseService();