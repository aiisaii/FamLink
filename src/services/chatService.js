import {
  collection,
  addDoc,
  query,
  orderBy,
  limit,
  onSnapshot,
  serverTimestamp,
  doc,
  updateDoc,
  deleteDoc,
  arrayUnion,
} from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage } from '../config/firebase';

export const chatService = {
  // Send a text message
  async sendMessage(familyId, senderId, senderName, text, senderPhotoURL = null) {
    try {
      const messageData = {
        familyId,
        senderId,
        senderName,
        text,
        senderPhotoURL,
        timestamp: serverTimestamp(),
        type: 'text',
        readBy: [senderId],
      };

      const docRef = await addDoc(collection(db, 'chats'), messageData);
      return { id: docRef.id, ...messageData };
    } catch (error) {
      throw new Error('Failed to send message');
    }
  },

  // Send an image message
  async sendImageMessage(familyId, senderId, senderName, imageUri, senderPhotoURL = null) {
    try {
      // Upload image to Firebase Storage
      const response = await fetch(imageUri);
      const blob = await response.blob();
      const imageRef = ref(storage, `chat-images/${familyId}/${Date.now()}`);
      await uploadBytes(imageRef, blob);
      const imageUrl = await getDownloadURL(imageRef);

      const messageData = {
        familyId,
        senderId,
        senderName,
        imageUrl,
        senderPhotoURL,
        timestamp: serverTimestamp(),
        type: 'image',
        readBy: [senderId],
      };

      const docRef = await addDoc(collection(db, 'chats'), messageData);
      return { id: docRef.id, ...messageData };
    } catch (error) {
      throw new Error('Failed to send image message');
    }
  },

  // Listen to family chat messages
  listenToFamilyChat(familyId, callback) {
    const q = query(
      collection(db, 'chats'),
      orderBy('timestamp', 'desc'),
      limit(100)
    );

    return onSnapshot(q, (snapshot) => {
      const messages = [];
      snapshot.forEach((doc) => {
        const message = { id: doc.id, ...doc.data() };
        if (message.familyId === familyId) {
          messages.push(message);
        }
      });
      
      // Sort by timestamp (oldest first for display)
      messages.sort((a, b) => {
        if (a.timestamp && b.timestamp) {
          return a.timestamp.toDate() - b.timestamp.toDate();
        }
        return 0;
      });
      
      callback(messages);
    });
  },

  // Mark message as read
  async markMessageAsRead(messageId, userId) {
    try {
      const messageRef = doc(db, 'chats', messageId);
      await updateDoc(messageRef, {
        readBy: arrayUnion(userId),
      });
    } catch (error) {
      console.error('Failed to mark message as read:', error);
    }
  },

  // Delete message
  async deleteMessage(messageId) {
    try {
      await deleteDoc(doc(db, 'chats', messageId));
    } catch (error) {
      throw new Error('Failed to delete message');
    }
  },

  // Get unread message count
  async getUnreadCount(familyId, userId) {
    try {
      const q = query(
        collection(db, 'chats'),
        orderBy('timestamp', 'desc')
      );

      return new Promise((resolve) => {
        const unsubscribe = onSnapshot(q, (snapshot) => {
          let count = 0;
          snapshot.forEach((doc) => {
            const message = doc.data();
            if (
              message.familyId === familyId &&
              message.senderId !== userId &&
              !message.readBy?.includes(userId)
            ) {
              count++;
            }
          });
          unsubscribe();
          resolve(count);
        });
      });
    } catch (error) {
      console.error('Failed to get unread count:', error);
      return 0;
    }
  },

  // Format timestamp for display
  formatTimestamp(timestamp) {
    if (!timestamp) return '';
    
    const now = new Date();
    const messageTime = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    const diffInHours = (now - messageTime) / (1000 * 60 * 60);
    
    if (diffInHours < 1) {
      return 'Just now';
    } else if (diffInHours < 24) {
      return messageTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } else if (diffInHours < 48) {
      return 'Yesterday';
    } else {
      return messageTime.toLocaleDateString();
    }
  },
};
