# KRE8 Multi-Platform Architecture

Creator marketplace platform with shared business logic across web and mobile applications.

## Project Structure

```
/KRE8
│
├── /backend                 # Node.js/Express API server
│   ├── controllers/
│   ├── models/
│   ├── routes/
│   ├── middleware/
│   ├── config/
│   └── server.js
│
├── /kre8-web               # React Web App (Current)
│   ├── public/
│   └── src/
│       ├── components/
│       ├── pages/
│       ├── styles/
│       ├── App.js
│       └── main.jsx
│
├── /kre8-mobile            # React Native (Expo) App
│   ├── App.js
│   ├── src/
│   │   ├── screens/
│   │   ├── components/
│   │   ├── navigation/
│   │   └── assets/
│   └── app.json
│
└── /shared                 # Cross-platform logic
    ├── api/
    │   └── client.js       # Unified API client
    ├── hooks/
    │   ├── useAuth.js      # Authentication logic
    │   ├── useGigs.js      # Gig management
    │   └── useMessages.js   # Messaging logic
    ├── utils/
    │   ├── validators.js   # Form validation
    │   └── helpers.js      # Utility functions
    └── index.js           # Main exports
```

## Architecture Benefits

### ✅ Single Source of Truth
- All business logic lives in `/shared`
- Both platforms import from the same source
- No duplicated API calls or state management

### ✅ Platform-Specific UI
- **Web**: React components with CSS, desktop layouts
- **Mobile**: React Native components, touch-optimized UI
- Shared logic handles all data operations

### ✅ Faster Development
- Add features once, deploy to both platforms
- Consistent behavior and validation
- Shared testing and error handling

## Getting Started

### Backend
```bash
cd backend
npm install
npm start
```

### Web App
```bash
cd kre8-web
npm install
npm start
```

### Mobile App
```bash
cd kre8-mobile
npm install
npm start
```

### Shared Logic
```bash
cd shared
npm install
```

## Environment Setup

### Web (.env.local)
```
REACT_APP_API_URL=http://localhost:5000/api
```

### Mobile (.env)
```
EXPO_PUBLIC_API_URL=http://localhost:5000/api
```

## Shared Logic Usage

### Web App
```javascript
import { useAuth, useGigs } from '../shared';

function MyComponent() {
  const { user, login, logout } = useAuth();
  const { gigs, loading } = useGigs();
  
  // Component logic...
}
```

### Mobile App
```javascript
import { useAuth, useGigs } from '../shared';

function MyScreen() {
  const { user, login, logout } = useAuth();
  const { gigs, loading } = useGigs();
  
  // Screen logic...
}
```

## Platform-Specific Features

### Web
- PWA capabilities
- Desktop layouts
- Mouse interactions
- localStorage for persistence

### Mobile
- Push notifications
- Camera integration
- Touch gestures
- SecureStore for persistence

## API Client Features

The shared API client handles:
- Authentication (Bearer tokens)
- Error handling (401/403 auto-logout)
- Platform-specific storage
- Request/response formatting
- All CRUD operations for gigs, users, messages

## Hooks Available

### useAuth
- Login, registration, logout
- Profile management
- Token handling
- Authentication state

### useGigs
- Fetch gigs (with filters)
- Create/update/delete gigs
- Gig applications
- Application management

### useMessages
- Conversations list
- Real-time messaging
- Message history
- Send/receive messages

## Validation & Helpers

Shared utilities for:
- Email/password validation
- Form data validation
- Currency/date formatting
- Text manipulation
- Platform detection

## Deployment

### Web
- Deploy to any static hosting (Vercel, Netlify, etc.)
- Environment variables for API URL

### Mobile
- Build with Expo
- Deploy to App Store/Google Play
- Environment variables for API URL

### Backend
- Deploy to any Node.js hosting
- PostgreSQL database
- JWT authentication

## Development Workflow

1. **Add new feature** to `/shared` first
2. **Test** with web app
3. **Implement** mobile UI components
4. **Test** mobile app
5. **Deploy** both platforms

This ensures consistent functionality and reduces development time by 50%.
