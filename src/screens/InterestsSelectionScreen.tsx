import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import { OnboardingStackScreenProps } from '../navigation/types';
import { Church } from '../services/churchService';

type Props = OnboardingStackScreenProps<'InterestsSelection'>;

// Define available interests/topics
const AVAILABLE_INTERESTS = [
  { id: 'bible-study', label: 'Bible Study', icon: '📖' },
  { id: 'prayer', label: 'Prayer Groups', icon: '🙏' },
  { id: 'worship', label: 'Worship & Music', icon: '🎵' },
  { id: 'youth', label: 'Youth Ministry', icon: '👥' },
  { id: 'seniors', label: 'Senior Ministry', icon: '👴' },
  { id: 'families', label: 'Family Ministry', icon: '👨‍👩‍👧‍👦' },
  { id: 'mens', label: "Men's Groups", icon: '👨' },
  { id: 'womens', label: "Women's Groups", icon: '👩' },
  { id: 'missions', label: 'Missions & Outreach', icon: '🌍' },
  { id: 'discipleship', label: 'Discipleship', icon: '✝️' },
  { id: 'community-service', label: 'Community Service', icon: '🤝' },
  { id: 'small-groups', label: 'Small Groups', icon: '👥' },
];

// Define meeting day preferences
const MEETING_DAYS = [
  { id: 'sunday', label: 'Sunday' },
  { id: 'monday', label: 'Monday' },
  { id: 'tuesday', label: 'Tuesday' },
  { id: 'wednesday', label: 'Wednesday' },
  { id: 'thursday', label: 'Thursday' },
  { id: 'friday', label: 'Friday' },
  { id: 'saturday', label: 'Saturday' },
];

interface OnboardingData {
  selectedChurch: Church;
  interests: string[];
  preferredMeetingDays: string[];
}

export const InterestsSelectionScreen: React.FC<Props> = ({ navigation, route }) => {
  const [selectedInterests, setSelectedInterests] = useState<string[]>([]);
  const [preferredMeetingDays, setPreferredMeetingDays] = useState<string[]>([]);

  // Get the selected church from previous screen
  const onboardingData = (route.params as any)?.onboardingData;
  const selectedChurch = onboardingData?.selectedChurch;

  const handleInterestToggle = (interestId: string) => {
    setSelectedInterests(prev => {
      if (prev.includes(interestId)) {
        return prev.filter(id => id !== interestId);
      } else {
        return [...prev, interestId];
      }
    });
  };

  const handleMeetingDayToggle = (dayId: string) => {
    setPreferredMeetingDays(prev => {
      if (prev.includes(dayId)) {
        return prev.filter(id => id !== dayId);
      } else {
        return [...prev, dayId];
      }
    });
  };

  const handleContinue = () => {
    if (selectedInterests.length === 0) {
      Alert.alert(
        'Interests Required',
        'Please select at least one interest to help us match you with relevant groups.'
      );
      return;
    }

    if (preferredMeetingDays.length === 0) {
      Alert.alert(
        'Meeting Days Required',
        'Please select at least one preferred meeting day.'
      );
      return;
    }

    // Navigate to preferences screen with all onboarding data
    const updatedOnboardingData: OnboardingData = {
      selectedChurch,
      interests: selectedInterests,
      preferredMeetingDays,
    };

    navigation.navigate('Preferences', {
      onboardingData: updatedOnboardingData as any,
    });
  };

  const renderInterestItem = (interest: typeof AVAILABLE_INTERESTS[0]) => {
    const isSelected = selectedInterests.includes(interest.id);
    
    return (
      <TouchableOpacity
        key={interest.id}
        style={[styles.interestItem, isSelected && styles.interestItemSelected]}
        onPress={() => handleInterestToggle(interest.id)}
        activeOpacity={0.7}
      >
        <Text style={styles.interestIcon}>{interest.icon}</Text>
        <Text style={[styles.interestLabel, isSelected && styles.interestLabelSelected]}>
          {interest.label}
        </Text>
        {isSelected && (
          <View style={styles.checkmark}>
            <Text style={styles.checkmarkText}>✓</Text>
          </View>
        )}
      </TouchableOpacity>
    );
  };

  const renderMeetingDayItem = (day: typeof MEETING_DAYS[0]) => {
    const isSelected = preferredMeetingDays.includes(day.id);
    
    return (
      <TouchableOpacity
        key={day.id}
        style={[styles.dayItem, isSelected && styles.dayItemSelected]}
        onPress={() => handleMeetingDayToggle(day.id)}
        activeOpacity={0.7}
      >
        <Text style={[styles.dayLabel, isSelected && styles.dayLabelSelected]}>
          {day.label}
        </Text>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        <View style={styles.content}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.title}>What interests you?</Text>
            <Text style={styles.subtitle}>
              Select topics that interest you so we can recommend relevant groups and events
            </Text>
          </View>

          {/* Interests Section */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Your Interests</Text>
            <Text style={styles.sectionSubtitle}>
              Select all that apply ({selectedInterests.length} selected)
            </Text>
            <View style={styles.interestsGrid}>
              {AVAILABLE_INTERESTS.map(renderInterestItem)}
            </View>
          </View>

          {/* Meeting Days Section */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Preferred Meeting Days</Text>
            <Text style={styles.sectionSubtitle}>
              When are you typically available? ({preferredMeetingDays.length} selected)
            </Text>
            <View style={styles.daysGrid}>
              {MEETING_DAYS.map(renderMeetingDayItem)}
            </View>
          </View>
        </View>
      </ScrollView>

      {/* Continue Button */}
      <View style={styles.buttonContainer}>
        <TouchableOpacity
          style={[
            styles.continueButton,
            (selectedInterests.length === 0 || preferredMeetingDays.length === 0) && 
            styles.continueButtonDisabled,
          ]}
          onPress={handleContinue}
          disabled={selectedInterests.length === 0 || preferredMeetingDays.length === 0}
          activeOpacity={0.8}
        >
          <Text
            style={[
              styles.continueButtonText,
              (selectedInterests.length === 0 || preferredMeetingDays.length === 0) && 
              styles.continueButtonTextDisabled,
            ]}
          >
            Continue
          </Text>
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
  interestsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -6,
  },
  interestItem: {
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    padding: 12,
    margin: 6,
    minWidth: '45%',
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#e9ecef',
  },
  interestItemSelected: {
    backgroundColor: '#f0f8ff',
    borderColor: '#007AFF',
  },
  interestIcon: {
    fontSize: 20,
    marginRight: 8,
  },
  interestLabel: {
    fontSize: 14,
    color: '#333333',
    flex: 1,
    fontWeight: '500',
  },
  interestLabelSelected: {
    color: '#007AFF',
    fontWeight: '600',
  },
  checkmark: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#007AFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 4,
  },
  checkmarkText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: 'bold',
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -6,
  },
  dayItem: {
    backgroundColor: '#f8f9fa',
    borderRadius: 20,
    paddingVertical: 10,
    paddingHorizontal: 16,
    margin: 6,
    borderWidth: 2,
    borderColor: '#e9ecef',
  },
  dayItemSelected: {
    backgroundColor: '#007AFF',
    borderColor: '#007AFF',
  },
  dayLabel: {
    fontSize: 14,
    color: '#333333',
    fontWeight: '500',
  },
  dayLabelSelected: {
    color: '#ffffff',
    fontWeight: '600',
  },
  buttonContainer: {
    paddingHorizontal: 24,
    paddingVertical: 20,
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: '#e9ecef',
  },
  continueButton: {
    backgroundColor: '#007AFF',
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 12,
    alignItems: 'center',
  },
  continueButtonDisabled: {
    backgroundColor: '#cccccc',
  },
  continueButtonText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '600',
  },
  continueButtonTextDisabled: {
    color: '#999999',
  },
});