# KRE8 Freelancer Marketplace

A comprehensive creator marketplace platform connecting freelancers, professionals, and companies with clients through gigs, messaging, and portfolio management.

## 🚀 Platform Overview

KRE8 is a full-featured marketplace platform that enables creators to showcase their skills, find gigs, manage applications, and communicate with clients. The platform supports multiple user types including freelancers, companies, admins, and clients.

## 🌟 Key Features

### Authentication & Profiles
- **Multi-method Authentication**: Email/password and Google OAuth integration
- **Complete Profile Management**: Skills, portfolio, social links, and avatar uploads
- **User Types**: Support for freelancers, companies, admins, and clients

### Gig Marketplace
- **Full Gig Lifecycle**: Post gigs, receive applications, manage projects
- **Advanced Search & Filtering**: Find opportunities by category, skills, location
- **Application Management**: Track and manage gig applications
- **Real-time Updates**: Live notifications for new opportunities

### Communication & Collaboration
- **Real-time Messaging**: WebSocket-based chat system
- **Portfolio System**: Drag-and-drop portfolio management
- **Creator Discovery**: Advanced filtering and search capabilities

### Platform Management
- **Admin Dashboard**: User management and platform analytics
- **Statistics & Insights**: Comprehensive platform metrics
- **Responsive Design**: Mobile-first UI with modern dark theme

## 🏗️ Project Structure

```
/KRE8
│
├── /backend                 # Node.js/Express API + PostgreSQL
│   ├── config/             # Database and authentication config
│   ├── middleware/         # Custom middleware
│   ├── models/             # Database models
│   ├── prisma/             # Database schema and migrations
│   ├── routes/             # API endpoints (auth, gigs, users, etc.)
│   ├── scripts/            # Database setup and utilities
│   └── server.js           # Main server entry point
│
├── /src                    # React Web Application
│   ├── components/         # Reusable UI components
│   │   ├── gigs/          # Gig-specific components
│   │   └── ...            # Other component categories
│   ├── context/            # React contexts (User, Notifications)
│   ├── pages/              # Page components
│   │   ├── Profile.js     # User profile management
│   │   ├── GigsPage.js    # Gig marketplace
│   │   ├── GigDetails.js  # Individual gig view
│   │   ├── AdminDashboard.js # Admin interface
│   │   └── ...            # Other pages
│   ├── styles/             # Global styles and design system
│   ├── utils/              # Utility functions and API helpers
│   └── App.js              # Main application component
│
├── /shared                 # Shared utilities and hooks
│   ├── api/                # API service functions
│   ├── hooks/              # Custom React hooks
│   └── utils/              # Shared utilities
│
├── /public                 # Static assets
└── /mdfiles               # Documentation files
```

## 🛠️ Technology Stack

### Frontend
- **React 18.3.1** - Core UI framework
- **React Router 6.30.1** - Client-side routing
- **React Icons 5.5.0** - Icon library
- **React Toastify 11.0.5** - Notification system
- **React Paystack 6.0.0** - Payment processing
- **CSS3** - Styling with custom design system

### Backend
- **Node.js** - Runtime environment
- **Express 4.18.2** - Web framework
- **PostgreSQL** - Primary database
- **Prisma 5.22.0** - ORM and database toolkit
- **JWT 9.0.2** - Authentication tokens
- **Passport.js 0.7.0** - Authentication middleware
- **Google OAuth 2.0** - Social authentication
- **Paystack 2.0.1** - Payment gateway
- **Multer 1.4.5** - File upload handling

### Development Tools
- **Prisma Studio** - Database management
- **Jest** - Testing framework
- **Nodemon** - Development server
- **ESLint** - Code linting

## 🚀 Getting Started

### Prerequisites
- Node.js (v14 or higher)
- PostgreSQL database
- Git

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd kre8_v1
   ```

2. **Install main dependencies**
   ```bash
   npm install
   ```

3. **Install backend dependencies**
   ```bash
   cd backend
   npm install
   cd ..
   ```

4. **Install shared dependencies**
   ```bash
   cd shared
   npm install
   cd ..
   ```

### Database Setup

1. **Set up PostgreSQL database**
   - Create a new database for KRE8
   - Note the connection string

2. **Configure environment variables**
   ```bash
   cd backend
   cp .env.example .env
   ```
   Edit `.env` with your database connection and other settings.

3. **Run database migrations**
   ```bash
   cd backend
   npm run db:setup
   ```

### Environment Configuration

**Backend (.env)**
```env
DATABASE_URL=postgresql://username:password@localhost:5432/kre8_db
JWT_SECRET=your-jwt-secret
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret
PAYSTACK_SECRET_KEY=your-paystack-secret
SESSION_SECRET=your-session-secret
NODE_ENV=development
```

**Frontend (.env.local)**
```env
REACT_APP_API_URL=http://localhost:5000/api
REACT_APP_GOOGLE_CLIENT_ID=your-google-client-id
```

### Running the Application

1. **Start the backend server**
   ```bash
   cd backend
   npm run dev
   ```
   Backend will run on `http://localhost:5000`

2. **Start the frontend application**
   ```bash
   npm start
   ```
   Frontend will run on `http://localhost:3000`

## 🌐 Available Pages & Routes

### Public Routes
- `/` - Landing page with hero section and features
- `/login` - User login (email/password + Google OAuth)
- `/signup` - User registration
- `/gigs` - Gig marketplace (public browsing)
- `/gig/:id` - Gig details (public view)
- `/about` - About page
- `/contact` - Contact page
- `/privacy` - Privacy policy
- `/terms` - Terms of service
- `/founders` - Info on Founders

### Authenticated Routes
- `/profile` - User profile management
- `/profile/:username` - View other user profiles
- `/create-gig` - Post new gig
- `/my-gigs` - Manage posted gigs
- `/my-applications` - View gig applications
- `/application-management` - Advanced application tracking
- `/hire-talent` - Find and hire talent

### Admin Routes
- `/admin/login` - Admin authentication
- `/admin/signup` - Admin registration
- `/admin/dashboard` - Admin dashboard with analytics

## 📡 API Endpoints

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `GET /api/auth/google` - Google OAuth
- `GET /api/auth/google/callback` - Google OAuth callback

### Users & Profiles
- `GET /api/users/profile` - Get current user profile
- `PUT /api/users/profile` - Update profile
- `POST /api/users/avatar` - Upload profile picture
- `GET /api/users/:username` - Get user by username

### Gigs Marketplace
- `GET /api/gigs` - Browse gigs with filtering
- `POST /api/gigs` - Create new gig
- `GET /api/gigs/:id` - Get gig details
- `POST /api/gigs/:id/apply` - Apply to gig
- `PUT /api/gigs/:id/status` - Update gig status
- `GET /api/my-applications` - Get user's applications

### Messaging
- `GET /api/messages` - Get conversations
- `POST /api/messages` - Send message
- `GET /api/messages/:conversationId` - Get conversation history

### Admin
- `GET /api/admin/users` - List users with filters
- `GET /api/admin/stats` - Platform statistics
- `PUT /api/admin/users/:id/ban` - Ban/unban users

## 🎨 Design System

The platform features a modern, dark-themed design with:
- **Color Scheme**: Orange-to-green gradients for CTAs, dark backgrounds
- **Typography**: Clean, minimal text with icon-based indicators
- **Layout**: Responsive grid system with mobile-first approach
- **Components**: Reusable UI components with consistent styling
- **Icons**: React Icons for consistent iconography

## 🔒 Security Features

- **JWT Authentication**: Secure token-based authentication
- **Password Hashing**: bcryptjs for secure password storage
- **Google OAuth**: Secure social authentication
- **CORS Protection**: Proper cross-origin resource sharing
- **Input Validation**: Server-side input sanitization
- **Session Management**: Secure session handling

## 🚀 Deployment

### Production Deployment (Render)
- **Frontend**: Deployed on Render with automatic builds
- **Backend**: API server on Render with PostgreSQL database
- **Environment**: Production-optimized configuration
- **SSL**: HTTPS enabled for secure connections

### Environment Variables for Production
```env
DATABASE_URL=postgresql://...
JWT_SECRET=production-secret
GOOGLE_CLIENT_ID=production-client-id
GOOGLE_CLIENT_SECRET=production-client-secret
PAYSTACK_SECRET_KEY=production-paystack-key
SESSION_SECRET=production-session-secret
NODE_ENV=production
```

## 🧪 Testing

```bash
# Run backend tests
cd backend
npm test

# Run specific test suites
npm run test:auth
npm run test:admin
```

## 📈 Platform Statistics

The admin dashboard provides comprehensive analytics including:
- **User Statistics**: Total users, freelancers, companies, clients
- **Gig Marketplace**: Active gigs, completed projects, pending applications
- **Geographic Distribution**: User locations and growth markets
- **Real-time Metrics**: Live platform activity monitoring

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📝 License

This project is licensed under the MIT License.

## 🆘 Support

For support or questions:
- Check the documentation in `/mdfiles`
- Review the API documentation in `/backend/README.md`
- Contact the development team

---

**KRE8** - Empowering creators to connect, collaborate, and thrive.
