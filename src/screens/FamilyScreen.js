import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { familyService } from '../services/familyService';
import { locationService } from '../services/locationService';
import useStore from '../store/useStore';

export default function FamilyScreen({ navigation }) {
  const [family, setFamily] = useState(null);
  const [familyMembers, setFamilyMembers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  
  const { user, userProfile, familyId, setFamilyMembers: setStoreFamilyMembers } = useStore();

  useEffect(() => {
    if (familyId) {
      loadFamilyData();
    } else {
      setIsLoading(false);
    }
  }, [familyId]);

  const loadFamilyData = async () => {
    try {
      setIsLoading(true);
      
      // Get family details
      const familyData = await familyService.getFamily(familyId);
      setFamily(familyData);
      
      // Get family members with status
      const membersWithStatus = await familyService.getFamilyMembersWithStatus(familyId);
      setFamilyMembers(membersWithStatus);
      setStoreFamilyMembers(membersWithStatus);
      
    } catch (error) {
      console.error('Failed to load family data:', error);
      Alert.alert('Error', 'Failed to load family information');
    } finally {
      setIsLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadFamilyData();
    setRefreshing(false);
  };

  const handleLeaveFamily = () => {
    Alert.alert(
      'Leave Family',
      'Are you sure you want to leave this family? You will lose access to family features.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Leave',
          style: 'destructive',
          onPress: async () => {
            try {
              await familyService.leaveFamily(familyId, user.uid);
              Alert.alert('Success', 'You have left the family');
              // Navigation will handle the redirect
            } catch (error) {
              Alert.alert('Error', 'Failed to leave family');
            }
          },
        },
      ]
    );
  };

  const handleRemoveMember = (memberId, memberName) => {
    Alert.alert(
      'Remove Member',
      `Are you sure you want to remove ${memberName} from the family?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            try {
              await familyService.removeFamilyMember(familyId, memberId, user.uid);
              Alert.alert('Success', `${memberName} has been removed from the family`);
              loadFamilyData();
            } catch (error) {
              Alert.alert('Error', error.message);
            }
          },
        },
      ]
    );
  };

  const getMemberStatus = (member) => {
    // This would be updated based on actual online status logic
    return {
      isOnline: true, // Placeholder - implement based on your logic
      lastSeen: new Date().toISOString(), // Placeholder
    };
  };

  const getDistanceFromCurrentUser = (memberLocation) => {
    if (!memberLocation || !userProfile?.currentLocation) return null;
    
    const distance = locationService.calculateDistance(
      userProfile.currentLocation.latitude,
      userProfile.currentLocation.longitude,
      memberLocation.latitude,
      memberLocation.longitude
    );
    
    return locationService.formatDistance(distance);
  };

  const renderFamilyMember = ({ item: member }) => {
    const status = getMemberStatus(member);
    const isCurrentUser = member.uid === user?.uid;
    const isAdmin = member.role === 'admin';
    const canRemove = family?.creatorId === user?.uid && !isCurrentUser;

    return (
      <View style={styles.memberCard}>
        <View style={styles.memberInfo}>
          <View style={styles.avatarContainer}>
            <Ionicons 
              name="person-circle" 
              size={50} 
              color={isAdmin ? '#FFD700' : '#007AFF'} 
            />
            {isAdmin && (
              <View style={styles.adminBadge}>
                <Ionicons name="star" size={12} color="white" />
              </View>
            )}
          </View>
          
          <View style={styles.memberDetails}>
            <Text style={styles.memberName}>
              {member.name} {isCurrentUser && '(You)'}
            </Text>
            <Text style={styles.memberRole}>
              {isAdmin ? 'Admin' : 'Member'}
            </Text>
            <View style={styles.statusRow}>
              <View style={[styles.statusDot, { backgroundColor: status.isOnline ? '#4CAF50' : '#F44336' }]} />
              <Text style={styles.statusText}>
                {status.isOnline ? 'Online' : 'Offline'}
              </Text>
            </View>
            {member.lastSeen && (
              <Text style={styles.lastSeen}>
                Last seen: {new Date(member.lastSeen).toLocaleString()}
              </Text>
            )}
          </View>
        </View>

        <View style={styles.memberActions}>
          {canRemove && (
            <TouchableOpacity
              style={styles.removeButton}
              onPress={() => handleRemoveMember(member.uid, member.name)}
            >
              <Ionicons name="person-remove" size={20} color="#F44336" />
            </TouchableOpacity>
          )}
          
          <TouchableOpacity
            style={styles.profileButton}
            onPress={() => navigation.navigate('MemberProfile', { memberId: member.uid })}
          >
            <Ionicons name="chevron-forward" size={20} color="#666" />
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <Ionicons name="people-outline" size={80} color="#ccc" />
      <Text style={styles.emptyStateTitle}>No Family Members</Text>
      <Text style={styles.emptyStateText}>
        {familyId ? 'Family members will appear here' : 'Join or create a family to get started'}
      </Text>
    </View>
  );

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>Loading family...</Text>
      </View>
    );
  }

  if (!familyId) {
    return (
      <View style={styles.noFamilyContainer}>
        <Ionicons name="people-outline" size={80} color="#ccc" />
        <Text style={styles.noFamilyTitle}>No Family Connected</Text>
        <Text style={styles.noFamilyText}>
          You need to create or join a family to use FamLink
        </Text>
        <TouchableOpacity style={styles.createFamilyButton}>
          <Text style={styles.createFamilyButtonText}>Create Family</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Family Header */}
      <View style={styles.familyHeader}>
        <View style={styles.familyInfo}>
          <Text style={styles.familyName}>{family?.name}</Text>
          <Text style={styles.memberCount}>
            {familyMembers.length} member{familyMembers.length !== 1 ? 's' : ''}
          </Text>
        </View>
        
        {family?.creatorId === user?.uid && (
          <TouchableOpacity style={styles.settingsButton}>
            <Ionicons name="settings" size={24} color="#007AFF" />
          </TouchableOpacity>
        )}
      </View>

      {/* Family Members List */}
      <FlatList
        data={familyMembers}
        renderItem={renderFamilyMember}
        keyExtractor={(item) => item.uid}
        contentContainerStyle={styles.membersList}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={renderEmptyState}
      />

      {/* Leave Family Button */}
      <TouchableOpacity style={styles.leaveButton} onPress={handleLeaveFamily}>
        <Ionicons name="exit-outline" size={20} color="#F44336" />
        <Text style={styles.leaveButtonText}>Leave Family</Text>
      </TouchableOpacity>
    </View>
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
  noFamilyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 30,
    backgroundColor: '#fff',
  },
  noFamilyTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 20,
    marginBottom: 10,
  },
  noFamilyText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 30,
  },
  createFamilyButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 30,
    paddingVertical: 15,
    borderRadius: 25,
  },
  createFamilyButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  familyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  familyInfo: {
    flex: 1,
  },
  familyName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 5,
  },
  memberCount: {
    fontSize: 16,
    color: '#666',
  },
  settingsButton: {
    padding: 10,
  },
  membersList: {
    padding: 20,
  },
  memberCard: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 15,
    marginBottom: 15,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  memberInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarContainer: {
    position: 'relative',
    marginRight: 15,
  },
  adminBadge: {
    position: 'absolute',
    top: -5,
    right: -5,
    backgroundColor: '#FFD700',
    borderRadius: 10,
    width: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  memberDetails: {
    flex: 1,
  },
  memberName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 5,
  },
  memberRole: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 5,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  statusText: {
    fontSize: 14,
    color: '#666',
  },
  lastSeen: {
    fontSize: 12,
    color: '#999',
  },
  memberActions: {
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  removeButton: {
    padding: 10,
    marginBottom: 10,
  },
  profileButton: {
    padding: 10,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyStateTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#666',
    marginTop: 20,
    marginBottom: 10,
  },
  emptyStateText: {
    fontSize: 16,
    color: '#999',
    textAlign: 'center',
  },
  leaveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    paddingVertical: 15,
    marginHorizontal: 20,
    marginBottom: 20,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#F44336',
  },
  leaveButtonText: {
    color: '#F44336',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
});
