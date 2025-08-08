import Config from 'react-native-config';

export interface EnvironmentConfig {
  supabaseUrl: string;
  supabaseAnonKey: string;
  nodeEnv: string;
}

class Environment {
  private config: EnvironmentConfig;

  constructor() {
    this.config = {
      supabaseUrl: Config.SUPABASE_URL || '',
      supabaseAnonKey: Config.SUPABASE_ANON_KEY || '',
      nodeEnv: Config.NODE_ENV || 'development',
    };

    this.validateConfig();
  }

  private validateConfig(): void {
    const requiredFields: (keyof EnvironmentConfig)[] = [
      'supabaseUrl',
      'supabaseAnonKey',
    ];

    const missingFields = requiredFields.filter(
      field => !this.config[field] || this.config[field].trim() === ''
    );

    if (missingFields.length > 0) {
      throw new Error(
        `Missing required environment variables: ${missingFields.join(', ')}`
      );
    }

    if (!this.config.supabaseUrl.startsWith('https://')) {
      throw new Error('SUPABASE_URL must be a valid HTTPS URL');
    }
  }

  get supabaseUrl(): string {
    return this.config.supabaseUrl;
  }

  get supabaseAnonKey(): string {
    return this.config.supabaseAnonKey;
  }

  get nodeEnv(): string {
    return this.config.nodeEnv;
  }

  get isDevelopment(): boolean {
    return this.config.nodeEnv === 'development';
  }

  get isStaging(): boolean {
    return this.config.nodeEnv === 'staging';
  }

  get isProduction(): boolean {
    return this.config.nodeEnv === 'production';
  }
}

export const environment = new Environment();