# KRE8 Creator Marketplace

Creator marketplace platform for connecting freelancers with clients.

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
├── /src                    # React Web App
│   ├── components/
│   ├── pages/
│   ├── styles/
│   ├── context/
│   ├── utils/
│   └── App.js
│
└── /shared                 # Shared utilities and hooks
    ├── api/
    ├── hooks/
    ├── utils/
    └── index.js
```

## Core Features

### ✅ Authentication & User Management
- Email/password registration and login
- Profile creation and management
- Skills and portfolio display

### ✅ Gig Marketplace
- Create and post gigs with detailed requirements
- Browse and search available gigs
- Apply to gigs with custom proposals
- Manage applications and responses

## Getting Started

### Backend
```bash
cd backend
npm install
npm start
```

### Web App
```bash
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

## Available Pages

- `/` - Landing page
- `/login` - User login
- `/signup` - User registration  
- `/profile` - User profile management
- `/gigs` - Gig marketplace
- `/gig/:id` - Gig details
- `/create-gig` - Post new gig

## Technology Stack

- **Frontend**: React 18, React Router, CSS3
- **Backend**: Node.js, Express, PostgreSQL
- **Authentication**: JWT tokens
- **Deployment**: Render (production)

## Development

The platform follows a clean architecture with:
- Component-based React frontend
- RESTful API backend
- Shared utilities and hooks
- Focus on core gig marketplace functionality
