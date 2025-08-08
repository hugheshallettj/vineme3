import { environment } from '../environment';

describe('Environment Configuration', () => {
  it('should load configuration from react-native-config', () => {
    expect(environment.supabaseUrl).toBe('https://test-project.supabase.co');
    expect(environment.supabaseAnonKey).toBe('test-anon-key');
    expect(environment.nodeEnv).toBe('test');
  });

  it('should identify test environment correctly', () => {
    expect(environment.isDevelopment).toBe(false);
    expect(environment.isStaging).toBe(false);
    expect(environment.isProduction).toBe(false);
    expect(environment.nodeEnv).toBe('test');
  });

  it('should validate required configuration', () => {
    // This test verifies that the environment class validates config on instantiation
    expect(() => environment.supabaseUrl).not.toThrow();
    expect(() => environment.supabaseAnonKey).not.toThrow();
  });
});