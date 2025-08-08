# Supabase Configuration

This directory contains the configuration files for integrating with Supabase in the VineMe mobile app.

## Files

### `environment.ts`
- Manages environment variables for different deployment environments
- Validates required configuration on startup
- Provides type-safe access to environment variables

### `supabase.ts`
- Creates and configures the Supabase client
- Sets up AsyncStorage for session persistence
- Configures authentication options for React Native

## Environment Setup

### 1. Environment Files
Create environment files for each deployment stage:

- `.env.development` - Development environment
- `.env.staging` - Staging environment  
- `.env.production` - Production environment

### 2. Required Variables
Each environment file must contain:

```bash
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your_anon_key
NODE_ENV=development|staging|production
```

### 3. Security Notes
- Environment files are excluded from git via `.gitignore`
- Use `.env.example` as a template for new environments
- Never commit actual API keys to version control

## Usage

### Basic Usage
```typescript
import { supabase } from '../config/supabase';
import { environment } from '../config/environment';

// Check environment
if (environment.isDevelopment) {
  console.log('Running in development mode');
}

// Use Supabase client
const { data, error } = await supabase
  .from('users')
  .select('*');
```

### Service Layer
Use the `SupabaseService` class for enhanced error handling:

```typescript
import { supabaseService } from '../services/supabaseService';

try {
  const session = await supabaseService.getCurrentSession();
  console.log('Current user:', session?.user);
} catch (error) {
  console.error('Auth error:', error.message);
}
```

## Error Handling

The `SupabaseService` provides comprehensive error handling:

- **Auth Errors**: User-friendly authentication error messages
- **Database Errors**: Proper handling of constraint violations
- **Network Errors**: Automatic retry with exponential backoff
- **Validation Errors**: Clear validation error messages

## Testing

Tests are located in `__tests__/` directory and cover:

- Environment configuration validation
- Supabase client initialization
- Service layer functionality

Run tests with:
```bash
npm test -- --testPathPattern="src/config"
```