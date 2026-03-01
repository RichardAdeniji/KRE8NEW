# KRE8 Mobile App

React Native mobile application for the KRE8 creator marketplace platform.

## Architecture

This mobile app shares business logic with the web application through the `/shared` directory:

- **API Client**: Handles all backend communication
- **Hooks**: Reusable React hooks for authentication, gigs, and messaging
- **Utils**: Shared validation and helper functions

## Getting Started

### Prerequisites

- Node.js 18+
- Expo CLI
- Physical iOS/Android device or emulator/simulator

### Installation

1. Install dependencies:
```bash
npm install
cd ../shared && npm install
```

2. Start the development server:
```bash
npm start
```

3. Run on device:
```bash
# iOS
npm run ios

# Android
npm run android

# Web (for testing)
npm run web
```

## Environment Variables

Create a `.env` file in the project root:

```
EXPO_PUBLIC_API_URL=https://your-backend-url.com/api
```

## Project Structure

```
kre8-mobile/
├── App.js                  # Main app entry point
├── app.json               # Expo configuration
├── src/
│   ├── screens/           # App screens
│   ├── components/        # Reusable components
│   ├── navigation/        # Navigation configuration
│   └── assets/           # Images, icons, etc.
└── shared/               # Shared logic with web app
    ├── api/
    ├── hooks/
    └── utils/
```

## Key Features

- **Authentication**: Login, registration, profile management
- **Gigs**: Browse, create, and manage gig listings
- **Messaging**: Real-time conversations with clients
- **Profiles**: User profiles and portfolios
- **Applications**: Apply for gigs and manage applications

## Platform-Specific Features

- **Push Notifications**: Using Expo Notifications
- **Camera Integration**: Image upload for profiles and gigs
- **Secure Storage**: Using Expo SecureStore for tokens
- **Native Navigation**: React Navigation for mobile UX

## Shared Logic

The mobile app imports all business logic from the `/shared` directory:

```javascript
import { useAuth, useGigs, useMessages } from '../shared';
```

This ensures:
- Single source of truth
- No duplicated code
- Consistent behavior across platforms
- Simultaneous feature updates

## Development Notes

- The app uses Expo for faster development
- AsyncStorage is replaced with SecureStore for security
- All API calls go through the shared API client
- UI components are mobile-specific but use shared state management
