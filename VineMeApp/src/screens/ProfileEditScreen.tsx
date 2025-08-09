import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Image,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { launchImageLibrary, ImagePickerResponse, MediaType } from 'react-native-image-picker';
import { ProfileStackScreenProps } from '../navigation/types';
import { useAuth } from '../contexts/AuthContext';
import { userService, UpdateUserProfileData } from '../services/userService';
import { churchService, Church } from '../services/churchService';
import { validateProfileForm } from '../utils/validation';
import { ProfileFormData, ValidationError } from '../types';
import { ServiceError } from '../services';

type ProfileEditScreenProps = ProfileStackScreenProps<'ProfileEdit'>;

export const ProfileEditScreen: React.FC<ProfileEditScreenProps> = ({ navigation }) => {
  const { user, refreshUser } = useAuth();
  const [formData, setFormData] = useState<ProfileFormData>({
    name: user?.name || '',
    service: user?.service || '',
  });
  const [avatarUri, setAvatarUri] = useState<string | null>(user?.avatar_url || null);
  const [churches, setChurches] = useState<Church[]>([]);
  const [selectedChurchId, setSelectedChurchId] = useState<string>(user?.church_id || '');
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errors, setErrors] = useState<ValidationError[]>([]);
  const [isUploadingImage, setIsUploadingImage] = useState(false);

  // Load churches when component mounts
  useEffect(() => {
    loadChurches();
  }, []);

  // Load available churches
  const loadChurches = async () => {
    try {
      setIsLoading(true);
      const churchData = await churchService.getChurches();
      setChurches(churchData);
    } catch (err) {
      const error = err as ServiceError;
      Alert.alert('Error', error.message || 'Failed to load churches');
    } finally {
      setIsLoading(false);
    }
  };

  // Handle form field changes
  const handleFieldChange = (field: keyof ProfileFormData, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value,
    }));

    // Clear field-specific errors
    setErrors(prev => prev.filter(error => error.field !== field));
  };

  // Handle church selection
  const handleChurchChange = (churchId: string) => {
    setSelectedChurchId(churchId);
    setErrors(prev => prev.filter(error => error.field !== 'church_id'));
  };

  // Handle avatar selection
  const handleAvatarPress = () => {
    Alert.alert(
      'Change Profile Picture',
      'Choose an option',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Choose from Library',
          onPress: selectImageFromLibrary,
        },
        ...(avatarUri ? [{
          text: 'Remove Photo',
          style: 'destructive' as const,
          onPress: removeAvatar,
        }] : []),
      ]
    );
  };

  // Select image from library
  const selectImageFromLibrary = () => {
    const options = {
      mediaType: 'photo' as MediaType,
      includeBase64: false,
      maxHeight: 2000,
      maxWidth: 2000,
      quality: 0.8,
    };

    launchImageLibrary(options, (response: ImagePickerResponse) => {
      if (response.didCancel || response.errorMessage) {
        return;
      }

      if (response.assets && response.assets[0]) {
        const asset = response.assets[0];
        if (asset.uri) {
          setAvatarUri(asset.uri);
        }
      }
    });
  };

  // Remove avatar
  const removeAvatar = () => {
    setAvatarUri(null);
  };

  // Upload avatar to Supabase storage
  const uploadAvatar = async (uri: string): Promise<string | null> => {
    try {
      setIsUploadingImage(true);
      
      // For now, we'll just return the local URI
      // In a real implementation, you would upload to Supabase storage
      // and return the public URL
      
      // TODO: Implement actual file upload to Supabase storage
      // const fileName = `avatar_${user?.id}_${Date.now()}.jpg`;
      // const { data, error } = await supabase.storage
      //   .from('avatars')
      //   .upload(fileName, formData);
      
      return uri;
    } catch (error) {
      console.error('Error uploading avatar:', error);
      return null;
    } finally {
      setIsUploadingImage(false);
    }
  };

  // Handle form submission
  const handleSave = async () => {
    if (!user) return;

    // Validate form data
    const validation = validateProfileForm(formData);
    
    // Add church validation
    if (!selectedChurchId) {
      validation.errors.push({
        field: 'church_id',
        message: 'Please select a church',
      });
      validation.isValid = false;
    }

    if (!validation.isValid) {
      setErrors(validation.errors);
      return;
    }

    try {
      setIsSaving(true);
      setErrors([]);

      // Prepare update data
      const updateData: UpdateUserProfileData = {
        name: formData.name.trim(),
        service: formData.service.trim() || undefined,
        church_id: selectedChurchId,
      };

      // Handle avatar upload if changed
      if (avatarUri && avatarUri !== user.avatar_url) {
        const uploadedUrl = await uploadAvatar(avatarUri);
        if (uploadedUrl) {
          updateData.avatar_url = uploadedUrl;
        }
      } else if (!avatarUri && user.avatar_url) {
        // User removed avatar
        updateData.avatar_url = undefined;
      }

      // Update user profile
      await userService.updateUserProfile(user.id, updateData);

      // Refresh user data
      await refreshUser();

      Alert.alert(
        'Success',
        'Your profile has been updated successfully.',
        [
          {
            text: 'OK',
            onPress: () => navigation.goBack(),
          },
        ]
      );
    } catch (err) {
      const error = err as ServiceError;
      Alert.alert(
        'Error',
        error.message || 'Failed to update profile. Please try again.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  // Get error for specific field
  const getFieldError = (field: string): string | undefined => {
    const error = errors.find(e => e.field === field);
    return error?.message;
  };

  // Render user avatar
  const renderAvatar = () => {
    if (avatarUri) {
      return (
        <Image
          source={{ uri: avatarUri }}
          style={styles.avatar}
          onError={() => {
            console.log('Avatar image failed to load');
          }}
        />
      );
    }

    // Default avatar with user's initials
    const initials = formData.name
      ? formData.name
          .split(' ')
          .map(n => n[0])
          .join('')
          .toUpperCase()
          .slice(0, 2)
      : '?';

    return (
      <View style={styles.defaultAvatar}>
        <Text style={styles.avatarText}>{initials}</Text>
      </View>
    );
  };

  // Render church picker
  const renderChurchPicker = () => {
    if (isLoading) {
      return (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="small" color="#6366f1" />
          <Text style={styles.loadingText}>Loading churches...</Text>
        </View>
      );
    }

    return (
      <View style={styles.churchContainer}>
        {churches.map((church) => (
          <TouchableOpacity
            key={church.id}
            style={[
              styles.churchOption,
              selectedChurchId === church.id && styles.churchOptionSelected,
            ]}
            onPress={() => handleChurchChange(church.id)}
          >
            <View style={styles.churchRadio}>
              {selectedChurchId === church.id && (
                <View style={styles.churchRadioSelected} />
              )}
            </View>
            <Text style={styles.churchName}>{church.name}</Text>
          </TouchableOpacity>
        ))}
      </View>
    );
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.contentContainer}
        keyboardShouldPersistTaps="handled"
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.cancelButton}
            onPress={() => navigation.goBack()}
          >
            <Text style={styles.cancelButtonText}>Cancel</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Edit Profile</Text>
          <TouchableOpacity
            style={[styles.saveButton, isSaving && styles.saveButtonDisabled]}
            onPress={handleSave}
            disabled={isSaving}
          >
            {isSaving ? (
              <ActivityIndicator size="small" color="#ffffff" testID="loading-indicator" />
            ) : (
              <Text style={styles.saveButtonText}>Save</Text>
            )}
          </TouchableOpacity>
        </View>

        {/* Avatar Section */}
        <View style={styles.avatarSection}>
          <TouchableOpacity
            style={styles.avatarContainer}
            onPress={handleAvatarPress}
            disabled={isUploadingImage}
          >
            {renderAvatar()}
            {isUploadingImage && (
              <View style={styles.avatarOverlay}>
                <ActivityIndicator size="small" color="#ffffff" />
              </View>
            )}
            <View style={styles.avatarEditIcon}>
              <Text style={styles.avatarEditText}>✎</Text>
            </View>
          </TouchableOpacity>
          <Text style={styles.avatarHint}>Tap to change profile picture</Text>
        </View>

        {/* Form Fields */}
        <View style={styles.formSection}>
          {/* Name Field */}
          <View style={styles.fieldContainer}>
            <Text style={styles.fieldLabel}>Full Name *</Text>
            <TextInput
              style={[
                styles.textInput,
                getFieldError('name') && styles.textInputError,
              ]}
              value={formData.name}
              onChangeText={(value) => handleFieldChange('name', value)}
              placeholder="Enter your full name"
              autoCapitalize="words"
              testID="name-input"
            />
            {getFieldError('name') && (
              <Text style={styles.errorText}>{getFieldError('name')}</Text>
            )}
          </View>

          {/* Service Field */}
          <View style={styles.fieldContainer}>
            <Text style={styles.fieldLabel}>Service (Optional)</Text>
            <TextInput
              style={styles.textInput}
              value={formData.service}
              onChangeText={(value) => handleFieldChange('service', value)}
              placeholder="e.g., 9:00 AM, 11:00 AM"
              testID="service-input"
            />
            {getFieldError('service') && (
              <Text style={styles.errorText}>{getFieldError('service')}</Text>
            )}
          </View>

          {/* Church Selection */}
          <View style={styles.fieldContainer}>
            <Text style={styles.fieldLabel}>Church *</Text>
            {renderChurchPicker()}
            {getFieldError('church_id') && (
              <Text style={styles.errorText}>{getFieldError('church_id')}</Text>
            )}
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  scrollView: {
    flex: 1,
  },
  contentContainer: {
    paddingBottom: 32,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  cancelButton: {
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  cancelButtonText: {
    color: '#6366f1',
    fontSize: 16,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1e293b',
  },
  saveButton: {
    backgroundColor: '#6366f1',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 6,
    minWidth: 60,
    alignItems: 'center',
  },
  saveButtonDisabled: {
    opacity: 0.6,
  },
  saveButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  avatarSection: {
    alignItems: 'center',
    paddingVertical: 32,
    backgroundColor: '#ffffff',
    marginTop: 16,
  },
  avatarContainer: {
    position: 'relative',
  },
  avatar: {
    width: 120,
    height: 120,
    borderRadius: 60,
  },
  defaultAvatar: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#6366f1',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    color: '#ffffff',
    fontSize: 48,
    fontWeight: 'bold',
  },
  avatarOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    borderRadius: 60,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarEditIcon: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: '#6366f1',
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#ffffff',
  },
  avatarEditText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  avatarHint: {
    marginTop: 8,
    fontSize: 14,
    color: '#64748b',
  },
  formSection: {
    backgroundColor: '#ffffff',
    marginTop: 16,
    paddingHorizontal: 16,
    paddingVertical: 24,
  },
  fieldContainer: {
    marginBottom: 24,
  },
  fieldLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  textInput: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    backgroundColor: '#ffffff',
  },
  textInputError: {
    borderColor: '#ef4444',
  },
  errorText: {
    color: '#ef4444',
    fontSize: 14,
    marginTop: 4,
  },
  churchContainer: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    backgroundColor: '#ffffff',
  },
  churchOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  churchOptionSelected: {
    backgroundColor: '#f0f9ff',
  },
  churchRadio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#d1d5db',
    marginRight: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  churchRadioSelected: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#6366f1',
  },
  churchName: {
    fontSize: 16,
    color: '#374151',
    flex: 1,
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
  },
  loadingText: {
    marginLeft: 8,
    fontSize: 14,
    color: '#64748b',
  },
});