import * as Location from 'expo-location';
import { ref, set, onValue, off } from 'firebase/database';
import { realtimeDb } from '../config/firebase';

export const locationService = {
  // Request location permissions
  async requestPermissions() {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        throw new Error('Location permission denied');
      }
      return true;
    } catch (error) {
      throw new Error('Failed to get location permission');
    }
  },

  // Get current location
  async getCurrentLocation() {
    try {
      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
        maximumAge: 10000,
        timeout: 15000,
      });
      
      return {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
        accuracy: location.coords.accuracy,
        timestamp: location.timestamp,
      };
    } catch (error) {
      throw new Error('Failed to get current location');
    }
  },

  // Start watching location
  startLocationTracking(userId, callback) {
    return Location.watchPositionAsync(
      {
        accuracy: Location.Accuracy.High,
        timeInterval: 10000, // Update every 10 seconds
        distanceInterval: 10, // Update every 10 meters
      },
      (location) => {
        const locationData = {
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
          accuracy: location.coords.accuracy,
          timestamp: location.timestamp,
          speed: location.coords.speed,
          heading: location.coords.heading,
        };
        
        // Update Firebase Realtime Database
        this.updateUserLocation(userId, locationData);
        
        // Call the callback with location data
        if (callback) {
          callback(locationData);
        }
      }
    );
  },

  // Update user location in Firebase
  async updateUserLocation(userId, locationData) {
    try {
      const locationRef = ref(realtimeDb, `locations/${userId}`);
      await set(locationRef, {
        ...locationData,
        lastUpdated: new Date().toISOString(),
      });
    } catch (error) {
      console.error('Failed to update location in Firebase:', error);
    }
  },

  // Listen to family member locations
  listenToFamilyLocations(familyId, callback) {
    const familyLocationsRef = ref(realtimeDb, 'locations');
    
    const unsubscribe = onValue(familyLocationsRef, (snapshot) => {
      const locations = snapshot.val();
      if (locations) {
        callback(locations);
      }
    });
    
    return unsubscribe;
  },

  // Calculate distance between two points
  calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371; // Earth's radius in kilometers
    const dLat = this.deg2rad(lat2 - lat1);
    const dLon = this.deg2rad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.deg2rad(lat1)) * Math.cos(this.deg2rad(lat2)) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const distance = R * c; // Distance in kilometers
    return distance;
  },

  // Convert degrees to radians
  deg2rad(deg) {
    return deg * (Math.PI / 180);
  },

  // Format distance for display
  formatDistance(distance) {
    if (distance < 1) {
      return `${Math.round(distance * 1000)}m`;
    } else if (distance < 10) {
      return `${distance.toFixed(1)}km`;
    } else {
      return `${Math.round(distance)}km`;
    }
  },

  // Get address from coordinates
  async getAddressFromCoordinates(latitude, longitude) {
    try {
      const reverseGeocode = await Location.reverseGeocodeAsync({
        latitude,
        longitude,
      });
      
      if (reverseGeocode.length > 0) {
        const address = reverseGeocode[0];
        return `${address.street || ''} ${address.city || ''} ${address.region || ''}`.trim();
      }
      return 'Unknown location';
    } catch (error) {
      return 'Unknown location';
    }
  },
};
