# FamLink - Family Location Tracker

A comprehensive React Native app for real-time family location tracking, communication, and safety alerts.

## 🚀 Features

### Core Functionality
- **Real-time Location Tracking**: GPS-based location sharing with family members
- **Family Management**: Create and manage family groups with member roles
- **Instant Communication**: Real-time chat with text and image support
- **Emergency Alerts**: SOS system with push notifications
- **Privacy Controls**: Granular control over location sharing and notifications

### Screens
- **Maps**: Real-time location display with family member pins
- **Family**: Family member list with online status and management
- **Alerts**: SOS notifications and emergency alerts
- **Chat**: Family group chat with media support
- **Settings**: App configuration and privacy settings
- **Profile**: User profile management and editing

## 🛠️ Tech Stack

- **Frontend**: React Native with Expo
- **Backend**: Firebase (Authentication, Firestore, Realtime Database, Storage, Cloud Messaging)
- **State Management**: Zustand
- **Navigation**: React Navigation
- **Maps**: React Native Maps
- **Location**: Expo Location
- **Notifications**: Expo Notifications
- **Image Handling**: Expo Image Picker

## 📱 Installation & Setup

### Prerequisites
- Node.js (v16 or higher)
- npm or yarn
- Expo CLI (`npm install -g @expo/cli`)
- iOS Simulator (for iOS development) or Android Emulator
- Firebase project

### 1. Clone the Repository
```bash
git clone <repository-url>
cd famlink
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Firebase Setup
1. Create a new Firebase project at [Firebase Console](https://console.firebase.google.com/)
2. Enable the following services:
   - Authentication (Email/Password)
   - Firestore Database
   - Realtime Database
   - Storage
   - Cloud Messaging (optional)

3. Copy your Firebase configuration from Project Settings > General > Your apps
4. Create a `.env` file in the root directory:

```env
# Firebase Configuration
EXPO_PUBLIC_FIREBASE_API_KEY=your_api_key_here
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
EXPO_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=123456789
EXPO_PUBLIC_FIREBASE_APP_ID=1:123456789:web:abcdef
EXPO_PUBLIC_FIREBASE_DATABASE_URL=https://your_project-default-rtdb.firebaseio.com
EXPO_PUBLIC_FIREBASE_VAPID_KEY=your_vapid_key_here

# Google Maps API Key (optional)
EXPO_PUBLIC_GOOGLE_MAPS_API_KEY=your_google_maps_api_key_here
```

### 4. Firebase Security Rules

#### Firestore Rules
```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Users can read/write their own profile
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
    
    // Family members can read family data
    match /families/{familyId} {
      allow read, write: if request.auth != null && 
        resource.data.members[request.auth.uid] != null;
    }
    
    // Chat messages - family members only
    match /chats/{messageId} {
      allow read, write: if request.auth != null && 
        resource.data.familyId in get(/databases/$(database)/documents/users/$(request.auth.uid)).data.familyId;
    }
    
    // Alerts - family members only
    match /alerts/{alertId} {
      allow read, write: if request.auth != null && 
        resource.data.familyId in get(/databases/$(database)/documents/users/$(request.auth.uid)).data.familyId;
    }
  }
}
```

#### Realtime Database Rules
```json
{
  "rules": {
    "locations": {
      "$userId": {
        ".read": "auth != null && (data.parent().parent().child('users').child(auth.uid).child('familyId').val() == data.parent().parent().child('users').child($userId).child('familyId').val())",
        ".write": "auth != null && auth.uid == $userId"
      }
    }
  }
}
```

### 5. Run the App
```bash
# Start the development server
npm start

# Run on iOS
npm run ios

# Run on Android
npm run android

# Run on web
npm run web
```

## 📱 App Usage

### First Time Setup
1. **Sign Up**: Create a new account with email and password
2. **Create Family**: Set up a new family group or join an existing one
3. **Permissions**: Grant location and notification permissions
4. **Invite Members**: Share family code with other family members

### Daily Usage
- **Location Sharing**: Automatically shares your location with family members
- **Family Chat**: Communicate with family members in real-time
- **Emergency Alerts**: Send SOS alerts in emergency situations
- **Privacy Control**: Toggle location sharing and notifications as needed

## 🔧 Configuration

### Location Tracking
- Update frequency: Every 10 seconds or 10 meters
- Accuracy: High precision GPS
- Background tracking: Supported with proper permissions

### Notifications
- SOS alerts: Immediate push notifications
- Chat messages: Real-time notifications
- Family updates: Member status changes

### Privacy Settings
- Location sharing toggle
- Notification preferences
- Family member visibility

## 🚨 Troubleshooting

### Common Issues

#### Location Not Working
- Check location permissions in device settings
- Ensure GPS is enabled
- Verify Firebase configuration

#### Authentication Errors
- Check Firebase project settings
- Verify environment variables
- Ensure Firebase services are enabled

#### Chat Not Loading
- Check internet connection
- Verify Firestore rules
- Check Firebase configuration

### Debug Mode
```bash
# Enable debug logging
export EXPO_DEBUG=true
npm start
```

## 📊 Performance

### Optimization Tips
- Location updates are throttled to prevent excessive API calls
- Images are compressed before upload
- Chat messages are paginated (100 messages per load)
- Real-time listeners are properly cleaned up

### Battery Usage
- Location tracking uses efficient GPS settings
- Background processing is minimized
- Network requests are batched when possible

## 🔒 Security Features

- Firebase Authentication with email/password
- Secure Firestore rules for data access
- Encrypted location data transmission
- Family-only data visibility
- User consent for location sharing

## 📈 Future Enhancements

- [ ] Push notifications for offline users
- [ ] Geofencing alerts
- [ ] Location history and analytics
- [ ] Multi-language support
- [ ] Dark mode implementation
- [ ] Offline mode support
- [ ] Advanced privacy controls
- [ ] Integration with emergency services

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

For support and questions:
- Email: support@famlink.com
- Documentation: [Wiki](link-to-wiki)
- Issues: [GitHub Issues](link-to-issues)

## 🙏 Acknowledgments

- Firebase team for the excellent backend services
- Expo team for the amazing development platform
- React Native community for continuous improvements
- All contributors and beta testers

---

**Note**: This app requires proper Firebase setup and Google Maps API key for full functionality. Make sure to follow the setup instructions carefully.
