import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  FlatList,
  TextInput,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { OnboardingStackScreenProps } from '../navigation/types';
import { churchService, Church } from '../services/churchService';
import { ServiceError } from '../services';

type Props = OnboardingStackScreenProps<'ChurchSelection'>;

interface OnboardingData {
  selectedChurch: Church | null;
}

export const ChurchSelectionScreen: React.FC<Props> = ({ navigation }) => {
  const [churches, setChurches] = useState<Church[]>([]);
  const [filteredChurches, setFilteredChurches] = useState<Church[]>([]);
  const [selectedChurch, setSelectedChurch] = useState<Church | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadChurches();
  }, []);

  useEffect(() => {
    filterChurches();
  }, [searchQuery, churches]);

  const loadChurches = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const churchData = await churchService.getChurches();
      setChurches(churchData);
      setFilteredChurches(churchData);
    } catch (err) {
      const serviceError = err as ServiceError;
      setError(serviceError.message);
      console.error('Error loading churches:', serviceError);
    } finally {
      setIsLoading(false);
    }
  };

  const filterChurches = () => {
    if (!searchQuery.trim()) {
      setFilteredChurches(churches);
      return;
    }

    const filtered = churches.filter(church =>
      church.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      church.city?.toLowerCase().includes(searchQuery.toLowerCase())
    );
    setFilteredChurches(filtered);
  };

  const handleChurchSelect = (church: Church) => {
    setSelectedChurch(church);
  };

  const handleContinue = () => {
    if (!selectedChurch) {
      Alert.alert('Church Required', 'Please select your church to continue.');
      return;
    }

    // Store the selected church in navigation params or context
    // For now, we'll pass it through navigation params
    navigation.navigate('InterestsSelection', {
      onboardingData: {
        selectedChurch,
      } as any, // We'll properly type this later
    });
  };

  const renderChurchItem = ({ item }: { item: Church }) => {
    const isSelected = selectedChurch?.id === item.id;
    
    return (
      <TouchableOpacity
        style={[styles.churchItem, isSelected && styles.churchItemSelected]}
        onPress={() => handleChurchSelect(item)}
        activeOpacity={0.7}
      >
        <View style={styles.churchInfo}>
          <Text style={[styles.churchName, isSelected && styles.churchNameSelected]}>
            {item.name}
          </Text>
          {item.city && item.state && (
            <Text style={[styles.churchLocation, isSelected && styles.churchLocationSelected]}>
              {item.city}, {item.state}
            </Text>
          )}
          {item.address && (
            <Text style={[styles.churchAddress, isSelected && styles.churchAddressSelected]}>
              {item.address}
            </Text>
          )}
        </View>
        {isSelected && (
          <View style={styles.checkmark}>
            <Text style={styles.checkmarkText}>✓</Text>
          </View>
        )}
      </TouchableOpacity>
    );
  };

  const renderEmptyState = () => {
    if (isLoading) {
      return null;
    }

    return (
      <View style={styles.emptyState}>
        <Text style={styles.emptyStateText}>
          {searchQuery ? 'No churches found matching your search.' : 'No churches available.'}
        </Text>
        {error && (
          <TouchableOpacity style={styles.retryButton} onPress={loadChurches}>
            <Text style={styles.retryButtonText}>Retry</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Select Your Church</Text>
          <Text style={styles.subtitle}>
            Choose the church you attend to connect with your community
          </Text>
        </View>

        {/* Search Input */}
        <View style={styles.searchContainer}>
          <TextInput
            style={styles.searchInput}
            placeholder="Search churches..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            autoCapitalize="words"
            autoCorrect={false}
          />
        </View>

        {/* Churches List */}
        <View style={styles.listContainer}>
          {isLoading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#007AFF" />
              <Text style={styles.loadingText}>Loading churches...</Text>
            </View>
          ) : (
            <FlatList
              data={filteredChurches}
              renderItem={renderChurchItem}
              keyExtractor={(item) => item.id}
              showsVerticalScrollIndicator={false}
              ListEmptyComponent={renderEmptyState}
              contentContainerStyle={styles.listContent}
            />
          )}
        </View>

        {/* Continue Button */}
        <View style={styles.buttonContainer}>
          <TouchableOpacity
            style={[
              styles.continueButton,
              !selectedChurch && styles.continueButtonDisabled,
            ]}
            onPress={handleContinue}
            disabled={!selectedChurch}
            activeOpacity={0.8}
          >
            <Text
              style={[
                styles.continueButtonText,
                !selectedChurch && styles.continueButtonTextDisabled,
              ]}
            >
              Continue
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  content: {
    flex: 1,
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
  searchContainer: {
    marginBottom: 20,
  },
  searchInput: {
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  listContainer: {
    flex: 1,
  },
  listContent: {
    paddingBottom: 20,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#666666',
  },
  churchItem: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 2,
    borderColor: '#e9ecef',
    flexDirection: 'row',
    alignItems: 'center',
  },
  churchItemSelected: {
    borderColor: '#007AFF',
    backgroundColor: '#f0f8ff',
  },
  churchInfo: {
    flex: 1,
  },
  churchName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 4,
  },
  churchNameSelected: {
    color: '#007AFF',
  },
  churchLocation: {
    fontSize: 14,
    color: '#666666',
    marginBottom: 2,
  },
  churchLocationSelected: {
    color: '#0056b3',
  },
  churchAddress: {
    fontSize: 12,
    color: '#999999',
  },
  churchAddressSelected: {
    color: '#0056b3',
  },
  checkmark: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#007AFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 12,
  },
  checkmarkText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyStateText: {
    fontSize: 16,
    color: '#666666',
    textAlign: 'center',
    marginBottom: 20,
  },
  retryButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  buttonContainer: {
    paddingVertical: 20,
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