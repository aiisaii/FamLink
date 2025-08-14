import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { locationService } from '../services/locationService';
import { alertService } from '../services/alertService';
import useStore from '../store/useStore';

const { width, height } = Dimensions.get('window');

export default function MapsScreen() {
  const [currentLocation, setCurrentLocation] = useState(null);
  const [familyLocations, setFamilyLocations] = useState({});
  const [isLoading, setIsLoading] = useState(true);
  const [locationPermission, setLocationPermission] = useState(false);
  const [isLocationTracking, setIsLocationTracking] = useState(false);
  
  const mapRef = useRef(null);
  const locationSubscription = useRef(null);
  
  const { user, userProfile, familyId, familyMembers, setCurrentLocation: setStoreLocation } = useStore();

  useEffect(() => {
    initializeLocation();
    return () => {
      if (locationSubscription.current) {
        locationSubscription.current.remove();
      }
    };
  }, []);

  useEffect(() => {
    if (familyId && locationPermission) {
      startLocationTracking();
      listenToFamilyLocations();
    }
  }, [familyId, locationPermission]);

  const initializeLocation = async () => {
    try {
      // Request location permissions
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Location Permission Required',
          'This app needs location access to track family members and send alerts.',
          [{ text: 'OK' }]
        );
        setIsLoading(false);
        return;
      }

      setLocationPermission(true);

      // Get current location
      const location = await locationService.getCurrentLocation();
      setCurrentLocation(location);
      setStoreLocation(location);

      // Center map on current location
      if (mapRef.current) {
        mapRef.current.animateToRegion({
          latitude: location.latitude,
          longitude: location.longitude,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        });
      }

      setIsLoading(false);
    } catch (error) {
      console.error('Location initialization failed:', error);
      Alert.alert('Error', 'Failed to get your location');
      setIsLoading(false);
    }
  };

  const startLocationTracking = () => {
    if (!user?.uid) return;

    try {
      locationSubscription.current = locationService.startLocationTracking(
        user.uid,
        (location) => {
          setCurrentLocation(location);
          setStoreLocation(location);
        }
      );
      setIsLocationTracking(true);
    } catch (error) {
      console.error('Failed to start location tracking:', error);
    }
  };

  const listenToFamilyLocations = () => {
    if (!familyId) return;

    // Listen to family member locations from Firebase
    const unsubscribe = locationService.listenToFamilyLocations(
      familyId,
      (locations) => {
        setFamilyLocations(locations);
      }
    );

    return unsubscribe;
  };

  const handleSOSAlert = async () => {
    if (!currentLocation || !familyId) {
      Alert.alert('Error', 'Unable to send SOS alert. Please check your location and family connection.');
      return;
    }

    Alert.alert(
      'Send SOS Alert',
      'This will send an emergency alert to all family members. Are you sure?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Send SOS',
          style: 'destructive',
          onPress: async () => {
            try {
              await alertService.sendSOSAlert(
                familyId,
                user.uid,
                userProfile?.displayName || 'Family Member',
                currentLocation,
                'SOS Alert! I need help immediately!'
              );
              Alert.alert('SOS Sent', 'Emergency alert has been sent to your family!');
            } catch (error) {
              Alert.alert('Error', 'Failed to send SOS alert. Please try again.');
            }
          },
        },
      ]
    );
  };

  const centerOnCurrentLocation = () => {
    if (currentLocation && mapRef.current) {
      mapRef.current.animateToRegion({
        latitude: currentLocation.latitude,
        longitude: currentLocation.longitude,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      });
    }
  };

  const getMarkerColor = (memberId) => {
    if (memberId === user?.uid) return '#007AFF'; // Blue for current user
    return '#FF6B6B'; // Red for family members
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>Getting your location...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={styles.map}
        provider={PROVIDER_GOOGLE}
        showsUserLocation={true}
        showsMyLocationButton={false}
        initialRegion={{
          latitude: currentLocation?.latitude || 37.78825,
          longitude: currentLocation?.longitude || -122.4324,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        }}
      >
        {/* Current user marker */}
        {currentLocation && (
          <Marker
            coordinate={{
              latitude: currentLocation.latitude,
              longitude: currentLocation.longitude,
            }}
            title="You"
            description="Your current location"
            pinColor={getMarkerColor(user?.uid)}
          />
        )}

        {/* Family member markers */}
        {Object.entries(familyLocations).map(([memberId, location]) => {
          if (memberId === user?.uid) return null; // Skip current user
          
          const member = familyMembers.find(m => m.uid === memberId);
          return (
            <Marker
              key={memberId}
              coordinate={{
                latitude: location.latitude,
                longitude: location.longitude,
              }}
              title={member?.name || 'Family Member'}
              description={`Last updated: ${new Date(location.lastUpdated).toLocaleTimeString()}`}
              pinColor={getMarkerColor(memberId)}
            />
          );
        })}
      </MapView>

      {/* SOS Button */}
      <TouchableOpacity style={styles.sosButton} onPress={handleSOSAlert}>
        <Ionicons name="warning" size={30} color="white" />
        <Text style={styles.sosButtonText}>SOS</Text>
      </TouchableOpacity>

      {/* Center Location Button */}
      <TouchableOpacity style={styles.centerButton} onPress={centerOnCurrentLocation}>
        <Ionicons name="locate" size={24} color="#007AFF" />
      </TouchableOpacity>

      {/* Location Status */}
      <View style={styles.statusContainer}>
        <View style={styles.statusItem}>
          <Ionicons 
            name={isLocationTracking ? 'location' : 'location-off'} 
            size={16} 
            color={isLocationTracking ? '#4CAF50' : '#F44336'} 
          />
          <Text style={styles.statusText}>
            {isLocationTracking ? 'Tracking Active' : 'Tracking Inactive'}
          </Text>
        </View>
        
        {familyMembers.length > 0 && (
          <View style={styles.statusItem}>
            <Ionicons name="people" size={16} color="#007AFF" />
            <Text style={styles.statusText}>
              {familyMembers.length} family members
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  map: {
    width,
    height,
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
  sosButton: {
    position: 'absolute',
    bottom: 120,
    right: 20,
    backgroundColor: '#FF0000',
    width: 70,
    height: 70,
    borderRadius: 35,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  sosButtonText: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
    marginTop: 2,
  },
  centerButton: {
    position: 'absolute',
    bottom: 200,
    right: 20,
    backgroundColor: 'white',
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  statusContainer: {
    position: 'absolute',
    top: 50,
    left: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    padding: 15,
    borderRadius: 10,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  statusItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  statusText: {
    marginLeft: 8,
    fontSize: 14,
    color: '#333',
    fontWeight: '500',
  },
});
