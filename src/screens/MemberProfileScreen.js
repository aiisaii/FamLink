import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { authService } from '../services/authService';
import { locationService } from '../services/locationService';
import useStore from '../store/useStore';

export default function MemberProfileScreen({ route, navigation }) {
  const { memberId } = route.params;
  const [memberProfile, setMemberProfile] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [editForm, setEditForm] = useState({});
  
  const { user, userProfile, familyMembers } = useStore();
  const isCurrentUser = memberId === user?.uid;
  const currentMember = familyMembers.find(m => m.uid === memberId);

  useEffect(() => {
    loadMemberProfile();
  }, [memberId]);

  const loadMemberProfile = async () => {
    try {
      setIsLoading(true);
      
      if (isCurrentUser) {
        // Load current user profile
        setMemberProfile(userProfile);
        setEditForm({
          displayName: userProfile?.displayName || '',
          phoneNumber: userProfile?.phoneNumber || '',
        });
      } else {
        // Load other member profile (limited info)
        const profile = await authService.getUserProfile(memberId);
        setMemberProfile(profile);
      }
    } catch (error) {
      console.error('Failed to load member profile:', error);
      Alert.alert('Error', 'Failed to load profile');
    } finally {
      setIsLoading(false);
    }
  };

  const handleEditToggle = () => {
    if (isEditing) {
      // Cancel editing
      setEditForm({
        displayName: userProfile?.displayName || '',
        phoneNumber: userProfile?.phoneNumber || '',
      });
    }
    setIsEditing(!isEditing);
  };

  const handleInputChange = (field, value) => {
    setEditForm(prev => ({ ...prev, [field]: value }));
  };

  const handleSaveProfile = async () => {
    if (!editForm.displayName.trim()) {
      Alert.alert('Error', 'Display name is required');
      return;
    }

    setIsSaving(true);
    try {
      await authService.updateUserProfile(user.uid, editForm);
      
      // Update local store
      const updatedProfile = { ...userProfile, ...editForm };
      // You would need to add a setUserProfile action to your store
      
      Alert.alert('Success', 'Profile updated successfully');
      setIsEditing(false);
      loadMemberProfile(); // Reload profile
    } catch (error) {
      Alert.alert('Error', 'Failed to update profile');
    } finally {
      setIsSaving(false);
    }
  };

  const handleChangePhoto = async () => {
    try {
      // Request permissions
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Required', 'Please allow access to your photo library');
        return;
      }

      // Pick image
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        // Here you would upload the image to Firebase Storage
        // and update the user profile with the new photo URL
        Alert.alert('Coming Soon', 'Photo upload feature will be available soon');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to change photo');
    }
  };

  const getMemberStatus = () => {
    // This would be updated based on actual online status logic
    return {
      isOnline: true, // Placeholder
      lastSeen: new Date().toISOString(), // Placeholder
    };
  };

  const getDistanceFromCurrentUser = () => {
    if (!memberProfile?.currentLocation || !userProfile?.currentLocation) return null;
    
    const distance = locationService.calculateDistance(
      userProfile.currentLocation.latitude,
      userProfile.currentLocation.longitude,
      memberProfile.currentLocation.latitude,
      memberProfile.currentLocation.longitude
    );
    
    return locationService.formatDistance(distance);
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>Loading profile...</Text>
      </View>
    );
  }

  if (!memberProfile) {
    return (
      <View style={styles.errorContainer}>
        <Ionicons name="person-off" size={80} color="#ccc" />
        <Text style={styles.errorTitle}>Profile Not Found</Text>
        <Text style={styles.errorText}>
          Unable to load the requested profile
        </Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Profile Header */}
      <View style={styles.profileHeader}>
        <View style={styles.avatarContainer}>
          {memberProfile.photoURL ? (
            <Image source={{ uri: memberProfile.photoURL }} style={styles.avatar} />
          ) : (
            <View style={styles.avatarPlaceholder}>
              <Ionicons name="person" size={60} color="#007AFF" />
            </View>
          )}
          
          {isCurrentUser && (
            <TouchableOpacity style={styles.changePhotoButton} onPress={handleChangePhoto}>
              <Ionicons name="camera" size={20} color="white" />
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.profileInfo}>
          {isEditing ? (
            <TextInput
              style={styles.editNameInput}
              value={editForm.displayName}
              onChangeText={(value) => handleInputChange('displayName', value)}
              placeholder="Enter name"
              maxLength={50}
            />
          ) : (
            <Text style={styles.profileName}>
              {memberProfile.displayName || 'Unknown User'}
            </Text>
          )}
          
          <Text style={styles.profileEmail}>{memberProfile.email}</Text>
          
          {currentMember && (
            <View style={styles.roleContainer}>
              <Ionicons 
                name={currentMember.role === 'admin' ? 'star' : 'person'} 
                size={16} 
                color={currentMember.role === 'admin' ? '#FFD700' : '#007AFF'} 
              />
              <Text style={styles.roleText}>
                {currentMember.role === 'admin' ? 'Admin' : 'Member'}
              </Text>
            </View>
          )}
        </View>

        {isCurrentUser && (
          <TouchableOpacity
            style={styles.editButton}
            onPress={handleEditToggle}
            disabled={isSaving}
          >
            <Ionicons 
              name={isEditing ? 'close' : 'create'} 
              size={20} 
              color="#007AFF" 
            />
            <Text style={styles.editButtonText}>
              {isEditing ? 'Cancel' : 'Edit'}
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Status Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Status</Text>
        
        <View style={styles.statusCard}>
          <View style={styles.statusRow}>
            <Ionicons name="ellipse" size={12} color="#4CAF50" />
            <Text style={styles.statusText}>Online</Text>
          </View>
          
          <View style={styles.statusRow}>
            <Ionicons name="time" size={16} color="#666" />
            <Text style={styles.statusText}>
              Last seen: {new Date().toLocaleString()}
            </Text>
          </View>
          
          {getDistanceFromCurrentUser() && (
            <View style={styles.statusRow}>
              <Ionicons name="location" size={16} color="#666" />
              <Text style={styles.statusText}>
                Distance: {getDistanceFromCurrentUser()}
              </Text>
            </View>
          )}
        </View>
      </View>

      {/* Contact Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Contact Information</Text>
        
        <View style={styles.contactCard}>
          {isEditing ? (
            <View style={styles.editField}>
              <Text style={styles.fieldLabel}>Phone Number</Text>
              <TextInput
                style={styles.editInput}
                value={editForm.phoneNumber}
                onChangeText={(value) => handleInputChange('phoneNumber', value)}
                placeholder="Enter phone number"
                keyboardType="phone-pad"
                maxLength={20}
              />
            </View>
          ) : (
            <View style={styles.contactField}>
              <Ionicons name="call" size={20} color="#007AFF" />
              <Text style={styles.contactText}>
                {memberProfile.phoneNumber || 'No phone number'}
              </Text>
            </View>
          )}
          
          <View style={styles.contactField}>
            <Ionicons name="mail" size={20} color="#007AFF" />
            <Text style={styles.contactText}>{memberProfile.email}</Text>
          </View>
        </View>
      </View>

      {/* Family Section */}
      {currentMember && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Family Information</Text>
          
          <View style={styles.familyCard}>
            <View style={styles.familyField}>
              <Ionicons name="people" size={20} color="#007AFF" />
              <Text style={styles.familyText}>
                Joined: {new Date(currentMember.joinedAt?.toDate?.() || currentMember.joinedAt).toLocaleDateString()}
              </Text>
            </View>
            
            <View style={styles.familyField}>
              <Ionicons name="shield-checkmark" size={20} color="#007AFF" />
              <Text style={styles.familyText}>
                Role: {currentMember.role === 'admin' ? 'Administrator' : 'Member'}
              </Text>
            </View>
          </View>
        </View>
      )}

      {/* Save Button */}
      {isEditing && (
        <View style={styles.saveSection}>
          <TouchableOpacity
            style={[styles.saveButton, isSaving && styles.saveButtonDisabled]}
            onPress={handleSaveProfile}
            disabled={isSaving}
          >
            {isSaving ? (
              <ActivityIndicator size="small" color="white" />
            ) : (
              <>
                <Ionicons name="checkmark" size={20} color="white" />
                <Text style={styles.saveButtonText}>Save Changes</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      )}

      <View style={styles.bottomSpacing} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#666',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 30,
    backgroundColor: '#fff',
  },
  errorTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 20,
    marginBottom: 10,
  },
  errorText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
  },
  profileHeader: {
    backgroundColor: '#fff',
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  avatarContainer: {
    position: 'relative',
    marginRight: 20,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
  },
  avatarPlaceholder: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  changePhotoButton: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: '#007AFF',
    width: 30,
    height: 30,
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 2,
  },
  profileInfo: {
    flex: 1,
  },
  profileName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 5,
  },
  editNameInput: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 5,
    borderBottomWidth: 1,
    borderBottomColor: '#007AFF',
    paddingVertical: 5,
  },
  profileEmail: {
    fontSize: 16,
    color: '#666',
    marginBottom: 8,
  },
  roleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  roleText: {
    fontSize: 14,
    color: '#666',
    marginLeft: 5,
  },
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
  },
  editButtonText: {
    fontSize: 16,
    color: '#007AFF',
    marginLeft: 5,
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginHorizontal: 20,
    marginBottom: 10,
    marginTop: 10,
  },
  statusCard: {
    backgroundColor: '#fff',
    marginHorizontal: 20,
    borderRadius: 12,
    padding: 20,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  statusText: {
    fontSize: 16,
    color: '#333',
    marginLeft: 10,
  },
  contactCard: {
    backgroundColor: '#fff',
    marginHorizontal: 20,
    borderRadius: 12,
    padding: 20,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  contactField: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
  },
  contactText: {
    fontSize: 16,
    color: '#333',
    marginLeft: 15,
  },
  editField: {
    marginBottom: 15,
  },
  fieldLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 5,
  },
  editInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    backgroundColor: '#f8f9fa',
  },
  familyCard: {
    backgroundColor: '#fff',
    marginHorizontal: 20,
    borderRadius: 12,
    padding: 20,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  familyField: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
  },
  familyText: {
    fontSize: 16,
    color: '#333',
    marginLeft: 15,
  },
  saveSection: {
    paddingHorizontal: 20,
    marginTop: 20,
  },
  saveButton: {
    backgroundColor: '#007AFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 15,
    borderRadius: 12,
    elevation: 2,
  },
  saveButtonDisabled: {
    backgroundColor: '#ccc',
  },
  saveButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  bottomSpacing: {
    height: 20,
  },
});
