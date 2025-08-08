import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { OnboardingStackScreenProps } from '../navigation/types';
import { Church } from '../services/churchService';
import { userService, CreateUserProfileData } from '../services/userService';
import { useAuth } from '../contexts/AuthContext';
import { ServiceError } from '../services';

type Props = OnboardingStackScreenProps<'Preferences'>;

// Define service options
const SERVICE_OPTIONS = [
  { id: 'first', label: '1st Service (8:00 AM)' },
  { id: 'second', label: '2nd Service (10:00 AM)' },
  { id: 'third', label: '3rd Service (12:00 PM)' },
  { id: 'evening', label: 'Evening Service (6:00 PM)' },
  { id: 'online', label: 'Online Service' },
  { id: 'varies', label: 'It varies' },
];

interface OnboardingData {
  selectedChurch: Church;
  interests: string[];
  preferredMeetingDays: string[];
}

export const PreferencesScreen: React.FC<Props> = ({ navigation, route }) => {
  const { session, refreshUser } = useAuth();
  const [selectedService, setSelectedService] = useState<string>('');
  const [displayName, setDisplayName] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Get the onboarding data from previous screens
  const onboardingData = (route.params as any)?.onboardingData as OnboardingData;

  const handleServiceSelect = (serviceId: string) => {
    setSelectedService(serviceId);
  };

  const handleCompleteOnboarding = async () => {
    if (!displayName.trim()) {
      Alert.alert('Name Required', 'Please enter your display name.');
      return;
    }

    if (!selectedService) {
      Alert.alert('Service Required', 'Please select which service you typically attend.');
      return;
    }

    if (!session?.user?.id) {
      Alert.alert('Error', 'Authentication error. Please try signing in again.');
      return;
    }

    if (!onboardingData?.selectedChurch) {
      Alert.alert('Error', 'Church selection is missing. Please go back and select your church.');
      return;
    }

    try {
      setIsLoading(true);

      // Create user profile in database
      const userProfileData: CreateUserProfileData = {
        id: session.user.id,
        email: session.user.email || '',
        name: displayName.trim(),
        church_id: onboardingData.selectedChurch.id,
        service: selectedService,
        role: 'member',
      };

      await userService.createUserProfile(userProfileData);

      // Store interests and preferences locally for now
      // In a real app, you might want to store these in a separate table
      // For MVP, we'll just store them in AsyncStorage or skip for now
      
      // Refresh user data to update onboarding status
      await refreshUser();

      // Show success message
      Alert.alert(
        'Welcome to VineMe!',
        'Your profile has been created successfully. You can now explore groups and events.',
        [
          {
            text: 'Get Started',
            onPress: () => {
              // Navigation will be handled automatically by the auth context
              // since isOnboarded will now be true
            },
          },
        ]
      );
    } catch (error) {
      const serviceError = error as ServiceError;
      console.error('Error completing onboarding:', serviceError);
      
      Alert.alert(
        'Error',
        serviceError.message || 'Failed to complete onboarding. Please try again.',
        [
          {
            text: 'Retry',
            onPress: handleCompleteOnboarding,
          },
          {
            text: 'Cancel',
            style: 'cancel',
          },
        ]
      );
    } finally {
      setIsLoading(false);
    }
  };

  const renderServiceOption = (service: typeof SERVICE_OPTIONS[0]) => {
    const isSelected = selectedService === service.id;
    
    return (
      <TouchableOpacity
        key={service.id}
        style={[styles.serviceItem, isSelected && styles.serviceItemSelected]}
        onPress={() => handleServiceSelect(service.id)}
        activeOpacity={0.7}
      >
        <Text style={[styles.serviceLabel, isSelected && styles.serviceLabelSelected]}>
          {service.label}
        </Text>
        {isSelected && (
          <View style={styles.checkmark}>
            <Text style={styles.checkmarkText}>✓</Text>
          </View>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        <View style={styles.content}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.title}>Final Details</Text>
            <Text style={styles.subtitle}>
              Just a few more details to personalize your experience
            </Text>
          </View>

          {/* Display Name Section */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Display Name</Text>
            <Text style={styles.sectionSubtitle}>
              How would you like others to see your name?
            </Text>
            <TextInput
              style={styles.nameInput}
              placeholder="Enter your display name"
              value={displayName}
              onChangeText={setDisplayName}
              autoCapitalize="words"
              autoCorrect={false}
              maxLength={50}
            />
          </View>

          {/* Service Preference Section */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Service Preference</Text>
            <Text style={styles.sectionSubtitle}>
              Which service do you typically attend at {onboardingData?.selectedChurch?.name}?
            </Text>
            <View style={styles.servicesContainer}>
              {SERVICE_OPTIONS.map(renderServiceOption)}
            </View>
          </View>

          {/* Summary Section */}
          <View style={styles.summarySection}>
            <Text style={styles.summaryTitle}>Summary</Text>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryLabel}>Church:</Text>
              <Text style={styles.summaryValue}>
                {onboardingData?.selectedChurch?.name || 'Not selected'}
              </Text>
            </View>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryLabel}>Interests:</Text>
              <Text style={styles.summaryValue}>
                {onboardingData?.interests?.length || 0} selected
              </Text>
            </View>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryLabel}>Preferred Days:</Text>
              <Text style={styles.summaryValue}>
                {onboardingData?.preferredMeetingDays?.length || 0} selected
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>

      {/* Complete Button */}
      <View style={styles.buttonContainer}>
        <TouchableOpacity
          style={[
            styles.completeButton,
            (!displayName.trim() || !selectedService || isLoading) && 
            styles.completeButtonDisabled,
          ]}
          onPress={handleCompleteOnboarding}
          disabled={!displayName.trim() || !selectedService || isLoading}
          activeOpacity={0.8}
        >
          {isLoading ? (
            <ActivityIndicator color="#ffffff" size="small" />
          ) : (
            <Text
              style={[
                styles.completeButtonText,
                (!displayName.trim() || !selectedService) && 
                styles.completeButtonTextDisabled,
              ]}
            >
              Complete Setup
            </Text>
          )}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  scrollView: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 24,
  },
  header: {
    paddingTop: 20,
    paddingBottom: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#666666',
    lineHeight: 22,
  },
  section: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 4,
  },
  sectionSubtitle: {
    fontSize: 14,
    color: '#666666',
    marginBottom: 16,
  },
  nameInput: {
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  servicesContainer: {
    gap: 12,
  },
  serviceItem: {
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 2,
    borderColor: '#e9ecef',
  },
  serviceItemSelected: {
    backgroundColor: '#f0f8ff',
    borderColor: '#007AFF',
  },
  serviceLabel: {
    fontSize: 16,
    color: '#333333',
    fontWeight: '500',
  },
  serviceLabelSelected: {
    color: '#007AFF',
    fontWeight: '600',
  },
  checkmark: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#007AFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkmarkText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  summarySection: {
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
  },
  summaryTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 16,
  },
  summaryItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  summaryLabel: {
    fontSize: 14,
    color: '#666666',
    fontWeight: '500',
  },
  summaryValue: {
    fontSize: 14,
    color: '#333333',
    fontWeight: '600',
  },
  buttonContainer: {
    paddingHorizontal: 24,
    paddingVertical: 20,
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: '#e9ecef',
  },
  completeButton: {
    backgroundColor: '#007AFF',
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
  },
  completeButtonDisabled: {
    backgroundColor: '#cccccc',
  },
  completeButtonText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '600',
  },
  completeButtonTextDisabled: {
    color: '#999999',
  },
});