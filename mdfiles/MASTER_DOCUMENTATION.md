# KRE8 Platform - Complete Documentation

## 📋 Table of Contents

1. [Project Overview](#project-overview)
2. [Quick Start Guide](#quick-start-guide)
3. [Detailed Setup Instructions](#detailed-setup-instructions)
4. [Production Deployment](#production-deployment)
5. [Database Management](#database-management)
6. [Security Configuration](#security-configuration)
7. [Implementation Summary](#implementation-summary)
8. [Troubleshooting](#troubleshooting)
9. [API Documentation](#api-documentation)
10. [Contributing Guidelines](#contributing-guidelines)

---

## 🚀 Project Overview

**KRE8** is a modern, responsive landing page and platform for the ultimate creator marketplace for Nigerian and global talent.

### Key Features
- **Modern Design**: Sleek, dark-themed UI with vibrant green accents
- **Fully Responsive**: Optimized for desktop, tablet, and mobile devices
- **React Components**: Modular component architecture for easy maintenance
- **Smooth Animations**: Engaging hover effects and transitions
- **Clean Code**: Well-organized and documented codebase
- **Authentication System**: User registration, login with JWT tokens
- **Gig Management**: Create, browse, and manage creative gigs
- **User Profiles**: Editable profiles with skills and portfolios
- **Search & Filtering**: Advanced search and filtering capabilities

### Tech Stack
- **Frontend**: React.js, CSS3, JavaScript
- **Backend**: Node.js, Express.js, Prisma ORM
- **Database**: SQLite (development) / PostgreSQL (production)
- **Authentication**: JWT tokens with bcrypt password hashing

---

## 🚀 Quick Start Guide

### Prerequisites
- Node.js v14 or higher
- npm (comes with Node.js)
- Git (optional, for version control)

### Installation Steps

1. **Navigate to project directory:**
   ```bash
   cd "c:/Users/HP/OneDrive/Documents/Monarch Personal Projects/kre8_v1"
   ```

2. **Install dependencies:**
   ```bash
   # Install frontend dependencies
   npm install

   # Install backend dependencies
   cd backend
   npm install
   ```

3. **Configure environment:**
   ```bash
   cd backend
   cp .env.example .env

   # Generate JWT secret
   node generate-jwt-secret.js
   ```

4. **Setup database:**
   ```bash
   cd backend
   npm run setup
   ```

5. **Start servers:**

   **Terminal 1 - Backend:**
   ```bash
   cd backend
   npm run dev
   ```

   **Terminal 2 - Frontend:**
   ```bash
   # From root directory
   npm start
   ```

6. **Access the application:**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:5000/api

---

## 🛠️ Detailed Setup Instructions

### Database Setup (SQLite for Development)

**Good News!** SQLite works locally with **ZERO additional installation** required!

```bash
cd backend
npm run setup
```

This creates:
- Local SQLite database (`dev.db`)
- Runs all migrations
- Generates Prisma Client

### Environment Configuration

**Development (`backend/.env`):**
```env
PORT=5000
NODE_ENV=development
DATABASE_URL="file:./dev.db"
JWT_SECRET=your-generated-secret-here
```

**Generate strong JWT secret:**
```bash
cd backend
node generate-jwt-secret.js
```

### Project Structure
```
kre8_v1/
├── backend/
│   ├── prisma/           # Database schema and migrations
│   ├── routes/           # API endpoints
│   ├── models/           # Database models
│   └── server.js         # Main server file
├── public/
│   └── index.html        # HTML template
├── src/
│   ├── components/       # React components
│   ├── pages/           # Page components
│   ├── styles/          # CSS stylesheets
│   ├── context/         # React context providers
│   └── App.js           # Main App component
├── package.json         # Frontend dependencies
└── README.md           # Project documentation
```

---

## 🌐 Production Deployment

### Option 1: Render.com (Recommended)

#### A. Setup PostgreSQL Database
1. Go to [render.com](https://render.com) and sign up
2. Click "New +" → "PostgreSQL"
3. Name: `kre8-database`
4. Select **Free** plan
5. Click "Create Database"
6. Copy the **External Database URL**

#### B. Deploy Backend
1. Push your code to GitHub
2. On Render: "New +" → "Web Service"
3. Connect your GitHub repository
4. Configure:
   - **Root Directory**: `backend`
   - **Build Command**: `npm install && npx prisma generate && npx prisma migrate deploy`
   - **Start Command**: `npm start`
   - **Environment Variables**:
     ```
     DATABASE_URL=your-postgres-url-from-step-A
     JWT_SECRET=generate-a-new-strong-secret
     NODE_ENV=production
     PORT=5000
     ```

#### C. Deploy Frontend
1. On Render: "New +" → "Static Site"
2. Connect your GitHub repository
3. Configure:
   - **Build Command**: `npm install && npm run build`
   - **Publish Directory**: `build`
   - **Environment Variables**:
     ```
     REACT_APP_API_URL=your-backend-url-from-step-B
     ```

### Option 2: Railway.app
1. Go to [railway.app](https://railway.app)
2. Click "New Project" → "Provision PostgreSQL"
3. Add your GitHub repository
4. Configure environment variables (same as Render)
5. Deploy!

### Option 3: Vercel + Supabase
**Database (Supabase):**
1. Go to [supabase.com](https://supabase.com)
2. Create new project
3. Copy PostgreSQL connection string

**Backend (Vercel):**
1. Deploy backend to Vercel
2. Add environment variables

**Frontend (Vercel):**
1. Deploy frontend to Vercel
2. Link to backend URL

---

## 🗄️ Database Management

### View Database with Prisma Studio
```bash
cd backend
npm run prisma:studio
```
Opens at: http://localhost:5555

### Database Schema

**Users Table:**
- Core: id, fullName, username, email, phoneNumber, password
- Profile: location, bio, hourlyRate, availability
- Skills: primarySkill, secondarySkill, additionalSkills
- Social: instagram, twitter, portfolio
- Metadata: userType, createdAt, updatedAt

**Gigs Table:**
- Fields: title, description, category, price, deliveryTime
- Status: active, paused, completed
- Relations: createdBy (User)

**SavedGigs Table:**
- Junction table for user bookmarks
- Relations: user, gig

### Useful Commands
```bash
# Create new migration
npm run prisma:migrate

# Generate Prisma Client
npm run prisma:generate

# Reset database (WARNING: Deletes all data!)
npx prisma migrate reset
```

### Switch from SQLite to PostgreSQL
1. Get PostgreSQL connection string
2. Update `backend/prisma/schema.prisma`:
   ```prisma
   datasource db {
     provider = "postgresql"  // Change from "sqlite"
     url      = env("DATABASE_URL")
   }
   ```
3. Update `backend/.env` with PostgreSQL URL
4. Run migrations: `npm run prisma:migrate && npm run prisma:generate`

---

## 🔐 Security Configuration

### JWT Secret Management

**Generate Strong Secret:**
```bash
cd backend
node generate-jwt-secret.js
```

**Security Best Practices:**
✅ **DO:**
- Store secrets in environment variables
- Use different secrets per environment
- Rotate secrets regularly (every 90 days)
- Use HTTPS in production

❌ **DON'T:**
- Commit `.env` files to Git
- Share secrets via email or chat
- Use weak or predictable secrets

### Password Security
- Passwords hashed with bcryptjs (10 rounds)
- Never stored in plain text
- Validated on registration

### API Security
- JWT authentication implemented
- Protected routes with middleware
- CORS enabled
- Rate limiting recommended
- Helmet.js for security headers

---

## 📋 Implementation Summary

### ✅ Completed Features

#### 1. Search & Filtering Backend Support
- Search by title or description (case-insensitive)
- Filter by category
- Filter by price range (budget)
- Pagination with filters

**API Endpoint:** `GET /api/gigs?page=1&limit=9&search=logo&category=Design&budget=Under $50`

#### 2. Gig Requirements in UI
- Requirements field in database schema
- CreateGig form includes requirements
- GigDetails page displays requirements

#### 3. Real User Statistics
- API endpoint: `GET /api/stats/user/:userId`
- Real-time user statistics calculation
- Profile page displays actual stats

**Statistics calculated:**
- Total Gigs, Active Gigs, Completed Gigs
- Member Since date, Days Since Member
- Rating (placeholder for future implementation)

### 🔧 Additional Fixes
- Removed dead code (unused Mongoose model)
- Improved data fetching efficiency
- Enhanced error handling

### 🎯 Testing Checklist
**Search & Filtering:**
- Search gigs by title and description
- Filter by categories and budget ranges
- Verify pagination works with filters

**User Stats:**
- Profile stats load correctly
- Gig counts update properly
- Member since date displays accurately

**Gig Requirements:**
- Create gigs with/without requirements
- View requirements in gig details

---

## 🚨 Troubleshooting

### Backend Issues
**"Cannot find module '@prisma/client'"**
```bash
cd backend
npm run prisma:generate
```

**"Port 5000 already in use"**
```bash
# Windows
netstat -ano | findstr :5000
taskkill /PID <PID> /F

# Mac/Linux
lsof -ti:5000 | xargs kill -9
```

**Database connection error:**
- Verify `DATABASE_URL` in `.env`
- For SQLite: Ensure `backend/prisma/` directory exists
- For PostgreSQL: Check connection string and network access

### Frontend Issues
**Network errors or CORS issues:**
- Ensure backend is running on port 5000
- Check browser console for errors
- Verify API URL configuration

### Database Issues
**"Database locked" (SQLite):**
- Close Prisma Studio
- Stop backend server
- Delete `backend/prisma/dev.db-journal`
- Restart

**Migration failed:**
```bash
cd backend
rm -rf prisma/migrations  # Mac/Linux
rmdir /s prisma\migrations  # Windows
npm run prisma:migrate
```

### Registration/Login Issues
1. Check backend terminal for error messages
2. Review browser console (F12) for network errors
3. Verify database connection
4. Ensure JWT_SECRET is set in `.env`

---

## 📚 API Documentation

### Authentication Endpoints
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `GET /api/auth/profile` - Get user profile (protected)

### Gig Management Endpoints
- `GET /api/gigs` - Get all gigs (with search/filter support)
- `POST /api/gigs` - Create new gig (protected)
- `GET /api/gigs/:id` - Get gig details
- `PUT /api/gigs/:id` - Update gig (protected)
- `DELETE /api/gigs/:id` - Delete gig (protected)

### User Management Endpoints
- `GET /api/users/profile` - Get user profile (protected)
- `PUT /api/users/profile` - Update user profile (protected)
- `GET /api/stats/user/:userId` - Get user statistics

### Search Parameters for Gigs
- `page` - Page number (default: 1)
- `limit` - Items per page (default: 10)
- `search` - Search term for title/description
- `category` - Filter by category
- `budget` - Budget range filter ("Under $50", "$50 - $100", etc.)

---

## 🤝 Contributing Guidelines

### Development Workflow
1. Create a feature branch from `main`
2. Make your changes
3. Test thoroughly
4. Commit with descriptive messages
5. Push and create a pull request

### Code Style
- Use consistent indentation (2 spaces)
- Follow React best practices
- Add comments for complex logic
- Keep components modular and reusable

### Testing
- Test all new features thoroughly
- Check responsive design on different devices
- Verify database operations work correctly
- Test error handling scenarios

---

## 📞 Support & Resources

### Need Help?
1. Check the [Troubleshooting](#troubleshooting) section
2. Review error messages in:
   - Backend terminal
   - Browser console (F12)
   - Network tab (F12 → Network)
3. Verify both servers are running
4. Check database connection

### Additional Resources
- **Prisma Docs**: https://www.prisma.io/docs
- **Express.js Guide**: https://expressjs.com/
- **React Documentation**: https://react.dev/
- **JWT Best Practices**: https://jwt.io/introduction

---

## 🎉 What's Included

✅ **Authentication System**
- User registration with validation
- JWT-based login system
- Protected routes and middleware
- Password hashing with bcryptjs

✅ **Gig Management**
- Create, read, update, delete gigs
- Browse and search functionality
- Category and budget filtering
- Save/bookmark system

✅ **User Profiles**
- Editable profile information
- Skills and availability settings
- Social media and portfolio links
- Real-time statistics display

✅ **Modern UI/UX**
- Responsive design (mobile/tablet/desktop)
- Dark theme with green accents
- Toast notifications
- Smooth animations and transitions

✅ **Developer Tools**
- Prisma Studio for database management
- Environment-based configuration
- Comprehensive error handling
- Production-ready deployment guides

---

## 🚀 Next Steps & Future Enhancements

### Immediate Improvements
1. **Search Debouncing** - Add delay before search API calls
2. **Loading States** - Skeleton loaders for better UX
3. **Error Boundaries** - Graceful error handling
4. **Stats Caching** - Cache user statistics for performance

### Future Features (Phase 2)
1. **Avatar Upload** - Profile picture functionality
2. **Rating System** - User reviews and ratings
3. **Messaging System** - Direct communication
4. **Payment Integration** - Stripe/PayPal support
5. **Email Verification** - Account verification
6. **Password Reset** - Forgot password functionality
7. **Advanced Search** - Enhanced filtering options
8. **Analytics Dashboard** - Platform statistics
9. **Notifications** - Real-time updates

---

**Built with ❤️ for the KRE8 community**

*Last updated: $(date)*
*Version: 1.0.0*
