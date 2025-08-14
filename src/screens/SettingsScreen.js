import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { authService } from '../services/authService';
import useStore from '../store/useStore';

export default function SettingsScreen() {
  const [isLoading, setIsLoading] = useState(false);
  const [isLocationSharing, setIsLocationSharing] = useState(true);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [darkMode, setDarkMode] = useState(false);
  
  const { user, userProfile, familyId, clearStore, setLocationSharing, setNotifications, setDarkMode: setStoreDarkMode } = useStore();

  useEffect(() => {
    // Load current settings from store
    if (userProfile) {
      setIsLocationSharing(userProfile.isLocationSharing ?? true);
      setNotificationsEnabled(userProfile.notificationsEnabled ?? true);
    }
  }, [userProfile]);

  const handleLocationSharingToggle = async (value) => {
    try {
      setIsLocationSharing(value);
      setLocationSharing(value);
      
      // Update in Firebase
      if (user?.uid) {
        await authService.updateUserProfile(user.uid, {
          isLocationSharing: value,
        });
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to update location sharing setting');
      setIsLocationSharing(!value); // Revert on error
    }
  };

  const handleNotificationsToggle = async (value) => {
    try {
      setNotificationsEnabled(value);
      setNotifications(value);
      
      // Update in Firebase
      if (user?.uid) {
        await authService.updateUserProfile(user.uid, {
          notificationsEnabled: value,
        });
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to update notifications setting');
      setNotificationsEnabled(!value); // Revert on error
    }
  };

  const handleDarkModeToggle = (value) => {
    setDarkMode(value);
    setStoreDarkMode(value);
  };

  const handleSignOut = () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: async () => {
            try {
              setIsLoading(true);
              await authService.signOut();
              clearStore();
            } catch (error) {
              Alert.alert('Error', 'Failed to sign out');
            } finally {
              setIsLoading(false);
            }
          },
        },
      ]
    );
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      'Delete Account',
      'This action cannot be undone. All your data will be permanently deleted.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            Alert.alert(
              'Confirm Deletion',
              'Are you absolutely sure? This will delete your account and remove you from your family.',
              [
                { text: 'Cancel', style: 'cancel' },
                {
                  text: 'Delete Forever',
                  style: 'destructive',
                  onPress: () => {
                    // Implement account deletion logic
                    Alert.alert('Not Implemented', 'Account deletion feature is not yet implemented');
                  },
                },
              ]
            );
          },
        },
      ]
    );
  };

  const renderSettingItem = ({ icon, title, subtitle, rightComponent, onPress, showBorder = true }) => (
    <TouchableOpacity
      style={[styles.settingItem, showBorder && styles.settingItemBorder]}
      onPress={onPress}
      disabled={!onPress}
    >
      <View style={styles.settingLeft}>
        <Ionicons name={icon} size={24} color="#007AFF" style={styles.settingIcon} />
        <View style={styles.settingText}>
          <Text style={styles.settingTitle}>{title}</Text>
          {subtitle && <Text style={styles.settingSubtitle}>{subtitle}</Text>}
        </View>
      </View>
      
      {rightComponent && (
        <View style={styles.settingRight}>
          {rightComponent}
        </View>
      )}
    </TouchableOpacity>
  );

  const renderSwitch = (value, onValueChange, disabled = false) => (
    <Switch
      value={value}
      onValueChange={onValueChange}
      trackColor={{ false: '#e0e0e0', true: '#007AFF' }}
      thumbColor={value ? '#fff' : '#f4f3f4'}
      disabled={disabled}
    />
  );

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>Signing out...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Profile Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Profile</Text>
        
        <View style={styles.profileCard}>
          <View style={styles.profileInfo}>
            <View style={styles.avatar}>
              <Ionicons name="person" size={40} color="#007AFF" />
            </View>
            <View style={styles.profileDetails}>
              <Text style={styles.profileName}>
                {userProfile?.displayName || 'User'}
              </Text>
              <Text style={styles.profileEmail}>{user?.email}</Text>
              {familyId && (
                <Text style={styles.profileFamily}>Family Member</Text>
              )}
            </View>
          </View>
        </View>
      </View>

      {/* Privacy & Security Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Privacy & Security</Text>
        
        {renderSettingItem({
          icon: 'location',
          title: 'Location Sharing',
          subtitle: 'Allow family members to see your location',
          rightComponent: renderSwitch(isLocationSharing, handleLocationSharingToggle),
        })}
        
        {renderSettingItem({
          icon: 'notifications',
          title: 'Push Notifications',
          subtitle: 'Receive alerts and chat notifications',
          rightComponent: renderSwitch(notificationsEnabled, handleNotificationsToggle),
        })}
        
        {renderSettingItem({
          icon: 'moon',
          title: 'Dark Mode',
          subtitle: 'Switch to dark theme',
          rightComponent: renderSwitch(darkMode, handleDarkModeToggle),
        })}
      </View>

      {/* Family Section */}
      {familyId && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Family</Text>
          
          {renderSettingItem({
            icon: 'people',
            title: 'Family Settings',
            subtitle: 'Manage family preferences and members',
            onPress: () => Alert.alert('Coming Soon', 'Family settings will be available soon'),
          })}
          
          {renderSettingItem({
            icon: 'shield-checkmark',
            title: 'Privacy Controls',
            subtitle: 'Control who can see your information',
            onPress: () => Alert.alert('Coming Soon', 'Privacy controls will be available soon'),
          })}
        </View>
      )}

      {/* App Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>App</Text>
        
        {renderSettingItem({
          icon: 'information-circle',
          title: 'About FamLink',
          subtitle: 'Version 1.0.0',
          onPress: () => Alert.alert('About FamLink', 'Family Location Tracker v1.0.0\n\nKeep your family safe and connected with real-time location sharing and instant communication.'),
        })}
        
        {renderSettingItem({
          icon: 'help-circle',
          title: 'Help & Support',
          subtitle: 'Get help and contact support',
          onPress: () => Alert.alert('Help & Support', 'For support, please contact:\n\nEmail: support@famlink.com\nPhone: 1-800-FAMLINK'),
        })}
        
        {renderSettingItem({
          icon: 'document-text',
          title: 'Terms of Service',
          subtitle: 'Read our terms and conditions',
          onPress: () => Alert.alert('Terms of Service', 'Terms of Service content will be displayed here.'),
        })}
        
        {renderSettingItem({
          icon: 'lock-closed',
          title: 'Privacy Policy',
          subtitle: 'Read our privacy policy',
          onPress: () => Alert.alert('Privacy Policy', 'Privacy Policy content will be displayed here.'),
        })}
      </View>

      {/* Account Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Account</Text>
        
        {renderSettingItem({
          icon: 'log-out',
          title: 'Sign Out',
          subtitle: 'Sign out of your account',
          onPress: handleSignOut,
          showBorder: false,
        })}
        
        {renderSettingItem({
          icon: 'trash',
          title: 'Delete Account',
          subtitle: 'Permanently delete your account',
          onPress: handleDeleteAccount,
          showBorder: false,
        })}
      </View>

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
  profileCard: {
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
  profileInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  profileDetails: {
    flex: 1,
  },
  profileName: {
    fontSize: 20,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  profileEmail: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  profileFamily: {
    fontSize: 12,
    color: '#007AFF',
    fontWeight: '500',
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    paddingVertical: 16,
    paddingHorizontal: 20,
  },
  settingItemBorder: {
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  settingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  settingIcon: {
    marginRight: 15,
  },
  settingText: {
    flex: 1,
  },
  settingTitle: {
    fontSize: 16,
    color: '#333',
    marginBottom: 2,
  },
  settingSubtitle: {
    fontSize: 14,
    color: '#666',
  },
  settingRight: {
    marginLeft: 10,
  },
  bottomSpacing: {
    height: 20,
  },
});
