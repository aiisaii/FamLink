import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

const useStore = create(
  persist(
    (set, get) => ({
      // Auth state
      user: null,
      isAuthenticated: false,
      
      // User profile
      userProfile: null,
      
      // Family data
      familyMembers: [],
      familyId: null,
      
      // Chat data
      chatMessages: [],
      unreadCount: 0,
      
      // Location data
      currentLocation: null,
      familyLocations: {},
      
      // App settings
      isLocationSharing: true,
      notificationsEnabled: true,
      darkMode: false,
      
      // Actions
      setUser: (user) => set({ user, isAuthenticated: !!user }),
      
      setUserProfile: (profile) => set({ userProfile: profile }),
      
      setFamilyMembers: (members) => set({ familyMembers: members }),
      
      addFamilyMember: (member) => {
        const { familyMembers } = get();
        set({ familyMembers: [...familyMembers, member] });
      },
      
      updateFamilyMember: (memberId, updates) => {
        const { familyMembers } = get();
        const updated = familyMembers.map(member =>
          member.id === memberId ? { ...member, ...updates } : member
        );
        set({ familyMembers: updated });
      },
      
      setFamilyId: (id) => set({ familyId: id }),
      
      addChatMessage: (message) => {
        const { chatMessages, unreadCount } = get();
        const newMessages = [...chatMessages, message];
        const newUnreadCount = message.senderId !== get().user?.uid ? unreadCount + 1 : unreadCount;
        set({ chatMessages: newMessages, unreadCount: newUnreadCount });
      },
      
      setChatMessages: (messages) => set({ chatMessages: messages, unreadCount: 0 }),
      
      setCurrentLocation: (location) => set({ currentLocation: location }),
      
      updateFamilyLocation: (memberId, location) => {
        const { familyLocations } = get();
        set({ 
          familyLocations: { 
            ...familyLocations, 
            [memberId]: location 
          } 
        });
      },
      
      setLocationSharing: (enabled) => set({ isLocationSharing: enabled }),
      
      setNotifications: (enabled) => set({ notificationsEnabled: enabled }),
      
      setDarkMode: (enabled) => set({ darkMode: enabled }),
      
      clearStore: () => set({
        user: null,
        isAuthenticated: false,
        userProfile: null,
        familyMembers: [],
        familyId: null,
        chatMessages: [],
        unreadCount: 0,
        currentLocation: null,
        familyLocations: {},
        isLocationSharing: true,
        notificationsEnabled: true,
        darkMode: false,
      }),
    }),
    {
      name: 'famlink-storage',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        userProfile: state.userProfile,
        familyId: state.familyId,
        isLocationSharing: state.isLocationSharing,
        notificationsEnabled: state.notificationsEnabled,
        darkMode: state.darkMode,
      }),
    }
  )
);

export default useStore;
