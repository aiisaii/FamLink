import {
  collection,
  addDoc,
  query,
  where,
  orderBy,
  onSnapshot,
  serverTimestamp,
  doc,
  updateDoc,
  arrayUnion,
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { getFCMToken } from '../config/firebase';

export const alertService = {
  // Send SOS alert
  async sendSOSAlert(familyId, senderId, senderName, location, message = 'SOS Alert!') {
    try {
      const alertData = {
        familyId,
        senderId,
        senderName,
        type: 'SOS',
        message,
        location,
        timestamp: serverTimestamp(),
        status: 'active',
        acknowledgedBy: [],
        resolved: false,
      };

      const docRef = await addDoc(collection(db, 'alerts'), alertData);
      
      // Send push notification to family members
      await this.sendPushNotification(familyId, 'SOS Alert', `${senderName} needs help!`);
      
      return { id: docRef.id, ...alertData };
    } catch (error) {
      throw new Error('Failed to send SOS alert');
    }
  },

  // Send general alert
  async sendGeneralAlert(familyId, senderId, senderName, type, message, location = null) {
    try {
      const alertData = {
        familyId,
        senderId,
        senderName,
        type,
        message,
        location,
        timestamp: serverTimestamp(),
        status: 'active',
        acknowledgedBy: [],
        resolved: false,
      };

      const docRef = await addDoc(collection(db, 'alerts'), alertData);
      return { id: docRef.id, ...alertData };
    } catch (error) {
      throw new Error('Failed to send alert');
    }
  },

  // Listen to family alerts
  listenToFamilyAlerts(familyId, callback) {
    const q = query(
      collection(db, 'alerts'),
      where('familyId', '==', familyId),
      orderBy('timestamp', 'desc')
    );

    return onSnapshot(q, (snapshot) => {
      const alerts = [];
      snapshot.forEach((doc) => {
        alerts.push({ id: doc.id, ...doc.data() });
      });
      callback(alerts);
    });
  },

  // Acknowledge alert
  async acknowledgeAlert(alertId, userId) {
    try {
      const alertRef = doc(db, 'alerts', alertId);
      await updateDoc(alertRef, {
        acknowledgedBy: arrayUnion(userId),
      });
    } catch (error) {
      throw new Error('Failed to acknowledge alert');
    }
  },

  // Resolve alert
  async resolveAlert(alertId) {
    try {
      const alertRef = doc(db, 'alerts', alertId);
      await updateDoc(alertRef, {
        resolved: true,
        status: 'resolved',
        resolvedAt: serverTimestamp(),
      });
    } catch (error) {
      throw new Error('Failed to resolve alert');
    }
  },

  // Get active alerts count
  async getActiveAlertsCount(familyId) {
    try {
      const q = query(
        collection(db, 'alerts'),
        where('familyId', '==', familyId),
        where('resolved', '==', false)
      );

      return new Promise((resolve) => {
        const unsubscribe = onSnapshot(q, (snapshot) => {
          unsubscribe();
          resolve(snapshot.size);
        });
      });
    } catch (error) {
      console.error('Failed to get active alerts count:', error);
      return 0;
    }
  },

  // Send push notification (placeholder - implement with your FCM setup)
  async sendPushNotification(familyId, title, body) {
    try {
      // This is a placeholder for FCM implementation
      // You would typically call your backend API to send FCM notifications
      console.log('Push notification:', { familyId, title, body });
      
      // Example implementation:
      // const response = await fetch('/api/send-notification', {
      //   method: 'POST',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify({ familyId, title, body }),
      // });
      
    } catch (error) {
      console.error('Failed to send push notification:', error);
    }
  },

  // Format alert timestamp
  formatAlertTimestamp(timestamp) {
    if (!timestamp) return '';
    
    const now = new Date();
    const alertTime = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    const diffInMinutes = (now - alertTime) / (1000 * 60);
    
    if (diffInMinutes < 1) {
      return 'Just now';
    } else if (diffInMinutes < 60) {
      return `${Math.round(diffInMinutes)}m ago`;
    } else if (diffInMinutes < 1440) {
      const hours = Math.round(diffInMinutes / 60);
      return `${hours}h ago`;
    } else {
      return alertTime.toLocaleDateString();
    }
  },

  // Get alert priority color
  getAlertPriorityColor(type) {
    switch (type) {
      case 'SOS':
        return '#FF0000'; // Red
      case 'Emergency':
        return '#FF6600'; // Orange
      case 'Warning':
        return '#FFCC00'; // Yellow
      case 'Info':
        return '#0066CC'; // Blue
      default:
        return '#666666'; // Gray
    }
  },
};
