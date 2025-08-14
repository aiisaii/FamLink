import {
  collection,
  addDoc,
  doc,
  getDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  onSnapshot,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from '../config/firebase';

export const familyService = {
  // Create a new family group
  async createFamily(creatorId, familyName, creatorName) {
    try {
      const familyData = {
        name: familyName,
        creatorId,
        members: [{
          uid: creatorId,
          name: creatorName,
          role: 'admin',
          joinedAt: serverTimestamp(),
        }],
        createdAt: serverTimestamp(),
        settings: {
          locationSharing: true,
          notifications: true,
          privacy: 'family-only',
        },
      };

      const docRef = await addDoc(collection(db, 'families'), familyData);
      
      // Update user profile with family ID
      await this.updateUserFamilyId(creatorId, docRef.id);
      
      return { id: docRef.id, ...familyData };
    } catch (error) {
      throw new Error('Failed to create family');
    }
  },

  // Join an existing family
  async joinFamily(familyId, userId, userName) {
    try {
      const familyRef = doc(db, 'families', familyId);
      const familyDoc = await getDoc(familyRef);
      
      if (!familyDoc.exists()) {
        throw new Error('Family not found');
      }

      const familyData = familyDoc.data();
      const newMember = {
        uid: userId,
        name: userName,
        role: 'member',
        joinedAt: serverTimestamp(),
      };

      await updateDoc(familyRef, {
        members: [...familyData.members, newMember],
      });

      // Update user profile with family ID
      await this.updateUserFamilyId(userId, familyId);
      
      return familyData;
    } catch (error) {
      throw new Error('Failed to join family');
    }
  },

  // Leave family
  async leaveFamily(familyId, userId) {
    try {
      const familyRef = doc(db, 'families', familyId);
      const familyDoc = await getDoc(familyRef);
      
      if (!familyDoc.exists()) {
        throw new Error('Family not found');
      }

      const familyData = familyDoc.data();
      const updatedMembers = familyData.members.filter(member => member.uid !== userId);

      if (updatedMembers.length === 0) {
        // Delete family if no members left
        await deleteDoc(familyRef);
      } else {
        // Update family members
        await updateDoc(familyRef, { members: updatedMembers });
      }

      // Remove family ID from user profile
      await this.updateUserFamilyId(userId, null);
      
      return true;
    } catch (error) {
      throw new Error('Failed to leave family');
    }
  },

  // Get family details
  async getFamily(familyId) {
    try {
      const familyDoc = await getDoc(doc(db, 'families', familyId));
      if (familyDoc.exists()) {
        return { id: familyDoc.id, ...familyDoc.data() };
      }
      return null;
    } catch (error) {
      throw new Error('Failed to get family details');
    }
  },

  // Listen to family updates
  listenToFamily(familyId, callback) {
    const familyRef = doc(db, 'families', familyId);
    
    return onSnapshot(familyRef, (doc) => {
      if (doc.exists()) {
        callback({ id: doc.id, ...doc.data() });
      }
    });
  },

  // Update family settings
  async updateFamilySettings(familyId, settings) {
    try {
      const familyRef = doc(db, 'families', familyId);
      await updateDoc(familyRef, { settings });
    } catch (error) {
      throw new Error('Failed to update family settings');
    }
  },

  // Remove family member (admin only)
  async removeFamilyMember(familyId, memberId, adminId) {
    try {
      const familyRef = doc(db, 'families', familyId);
      const familyDoc = await getDoc(familyRef);
      
      if (!familyDoc.exists()) {
        throw new Error('Family not found');
      }

      const familyData = familyDoc.data();
      const admin = familyData.members.find(member => member.uid === adminId);
      
      if (!admin || admin.role !== 'admin') {
        throw new Error('Only admins can remove members');
      }

      const updatedMembers = familyData.members.filter(member => member.uid !== memberId);
      
      await updateDoc(familyRef, { members: updatedMembers });
      
      // Remove family ID from removed member's profile
      await this.updateUserFamilyId(memberId, null);
      
      return true;
    } catch (error) {
      throw new Error('Failed to remove family member');
    }
  },

  // Update user's family ID in their profile
  async updateUserFamilyId(userId, familyId) {
    try {
      const userRef = doc(db, 'users', userId);
      await updateDoc(userRef, { familyId });
    } catch (error) {
      console.error('Failed to update user family ID:', error);
    }
  },

  // Get family members with online status
  async getFamilyMembersWithStatus(familyId) {
    try {
      const family = await this.getFamily(familyId);
      if (!family) return [];

      // Get online status from locations
      const membersWithStatus = family.members.map(member => ({
        ...member,
        isOnline: false, // This would be updated based on location data
        lastSeen: null,
      }));

      return membersWithStatus;
    } catch (error) {
      console.error('Failed to get family members with status:', error);
      return [];
    }
  },

  // Check if user is family admin
  async isFamilyAdmin(familyId, userId) {
    try {
      const family = await this.getFamily(familyId);
      if (!family) return false;

      const member = family.members.find(m => m.uid === userId);
      return member?.role === 'admin';
    } catch (error) {
      return false;
    }
  },
};
