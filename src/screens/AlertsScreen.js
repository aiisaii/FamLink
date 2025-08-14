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
import { alertService } from '../services/alertService';
import useStore from '../store/useStore';

export default function AlertsScreen() {
  const [alerts, setAlerts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  
  const { user, familyId, setUnreadCount } = useStore();

  useEffect(() => {
    if (familyId) {
      loadAlerts();
    } else {
      setIsLoading(false);
    }
  }, [familyId]);

  const loadAlerts = async () => {
    try {
      setIsLoading(true);
      
      // Listen to family alerts
      const unsubscribe = alertService.listenToFamilyAlerts(familyId, (alertsData) => {
        setAlerts(alertsData);
        
        // Update unread count
        const unreadCount = alertsData.filter(alert => 
          !alert.resolved && !alert.acknowledgedBy?.includes(user?.uid)
        ).length;
        setUnreadCount(unreadCount);
      });
      
      return unsubscribe;
    } catch (error) {
      console.error('Failed to load alerts:', error);
      Alert.alert('Error', 'Failed to load alerts');
    } finally {
      setIsLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadAlerts();
    setRefreshing(false);
  };

  const handleAcknowledgeAlert = async (alertId) => {
    try {
      await alertService.acknowledgeAlert(alertId, user.uid);
      // The listener will automatically update the alerts
    } catch (error) {
      Alert.alert('Error', 'Failed to acknowledge alert');
    }
  };

  const handleResolveAlert = async (alertId) => {
    try {
      await alertService.resolveAlert(alertId);
      // The listener will automatically update the alerts
    } catch (error) {
      Alert.alert('Error', 'Failed to resolve alert');
    }
  };

  const getAlertIcon = (type) => {
    switch (type) {
      case 'SOS':
        return { name: 'warning', color: '#FF0000' };
      case 'Emergency':
        return { name: 'alert-circle', color: '#FF6600' };
      case 'Warning':
        return { name: 'information-circle', color: '#FFCC00' };
      case 'Info':
        return { name: 'information', color: '#0066CC' };
      default:
        return { name: 'notifications', color: '#666666' };
    }
  };

  const getAlertPriority = (type) => {
    switch (type) {
      case 'SOS':
        return 'High';
      case 'Emergency':
        return 'Medium';
      case 'Warning':
        return 'Low';
      case 'Info':
        return 'Info';
      default:
        return 'Normal';
    }
  };

  const renderAlert = ({ item: alert }) => {
    const icon = getAlertIcon(alert.type);
    const priority = getAlertPriority(alert.type);
    const isAcknowledged = alert.acknowledgedBy?.includes(user?.uid);
    const isResolved = alert.resolved;
    const isFromCurrentUser = alert.senderId === user?.uid;

    return (
      <View style={[styles.alertCard, isResolved && styles.resolvedAlert]}>
        <View style={styles.alertHeader}>
          <View style={styles.alertType}>
            <Ionicons name={icon.name} size={24} color={icon.color} />
            <View style={styles.alertTypeInfo}>
              <Text style={[styles.alertTypeText, { color: icon.color }]}>
                {alert.type}
              </Text>
              <Text style={styles.alertPriority}>{priority} Priority</Text>
            </View>
          </View>
          
          <View style={styles.alertStatus}>
            {isResolved ? (
              <View style={styles.statusBadge}>
                <Ionicons name="checkmark-circle" size={16} color="#4CAF50" />
                <Text style={styles.statusText}>Resolved</Text>
              </View>
            ) : isAcknowledged ? (
              <View style={styles.statusBadge}>
                <Ionicons name="eye" size={16} color="#FF9800" />
                <Text style={styles.statusText}>Acknowledged</Text>
              </View>
            ) : (
              <View style={styles.statusBadge}>
                <Ionicons name="ellipse" size={16} color="#F44336" />
                <Text style={styles.statusText}>New</Text>
              </View>
            )}
          </View>
        </View>

        <View style={styles.alertContent}>
          <Text style={styles.alertMessage}>{alert.message}</Text>
          
          <View style={styles.alertDetails}>
            <View style={styles.detailRow}>
              <Ionicons name="person" size={16} color="#666" />
              <Text style={styles.detailText}>
                From: {alert.senderName}
              </Text>
            </View>
            
            <View style={styles.detailRow}>
              <Ionicons name="time" size={16} color="#666" />
              <Text style={styles.detailText}>
                {alertService.formatAlertTimestamp(alert.timestamp)}
              </Text>
            </View>
            
            {alert.location && (
              <View style={styles.detailRow}>
                <Ionicons name="location" size={16} color="#666" />
                <Text style={styles.detailText}>
                  Location: {alert.location.latitude.toFixed(4)}, {alert.location.longitude.toFixed(4)}
                </Text>
              </View>
            )}
          </View>
        </View>

        {!isResolved && (
          <View style={styles.alertActions}>
            {!isAcknowledged && !isFromCurrentUser && (
              <TouchableOpacity
                style={styles.actionButton}
                onPress={() => handleAcknowledgeAlert(alert.id)}
              >
                <Ionicons name="eye" size={16} color="#FF9800" />
                <Text style={styles.actionButtonText}>Acknowledge</Text>
              </TouchableOpacity>
            )}
            
            {!isResolved && (
              <TouchableOpacity
                style={styles.actionButton}
                onPress={() => handleResolveAlert(alert.id)}
              >
                <Ionicons name="checkmark" size={16} color="#4CAF50" />
                <Text style={styles.actionButtonText}>Resolve</Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </View>
    );
  };

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <Ionicons name="notifications-off" size={80} color="#ccc" />
      <Text style={styles.emptyStateTitle}>No Alerts</Text>
      <Text style={styles.emptyStateText}>
        {familyId ? 'You\'re all caught up! No active alerts.' : 'Join a family to receive alerts'}
      </Text>
    </View>
  );

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>Loading alerts...</Text>
      </View>
    );
  }

  if (!familyId) {
    return (
      <View style={styles.noFamilyContainer}>
        <Ionicons name="notifications-off" size={80} color="#ccc" />
        <Text style={styles.noFamilyTitle}>No Family Connected</Text>
        <Text style={styles.noFamilyText}>
          You need to be part of a family to receive alerts
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Family Alerts</Text>
        <Text style={styles.headerSubtitle}>
          {alerts.filter(alert => !alert.resolved).length} active alerts
        </Text>
      </View>

      {/* Alerts List */}
      <FlatList
        data={alerts}
        renderItem={renderAlert}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.alertsList}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={renderEmptyState}
        showsVerticalScrollIndicator={false}
      />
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
  },
  header: {
    backgroundColor: '#fff',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 5,
  },
  headerSubtitle: {
    fontSize: 16,
    color: '#666',
  },
  alertsList: {
    padding: 20,
  },
  alertCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    marginBottom: 15,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    overflow: 'hidden',
  },
  resolvedAlert: {
    opacity: 0.7,
  },
  alertHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  alertType: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  alertTypeInfo: {
    marginLeft: 12,
  },
  alertTypeText: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 2,
  },
  alertPriority: {
    fontSize: 12,
    color: '#666',
  },
  alertStatus: {
    alignItems: 'flex-end',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    color: '#666',
    marginLeft: 4,
  },
  alertContent: {
    padding: 15,
  },
  alertMessage: {
    fontSize: 16,
    color: '#333',
    marginBottom: 15,
    lineHeight: 22,
  },
  alertDetails: {
    gap: 8,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  detailText: {
    fontSize: 14,
    color: '#666',
    marginLeft: 8,
  },
  alertActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    padding: 15,
    paddingTop: 0,
    gap: 10,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  actionButtonText: {
    fontSize: 14,
    color: '#333',
    marginLeft: 6,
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
});
