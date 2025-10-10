# KRE8 Platform - Complete Setup Guide

**Welcome to KRE8!** This guide will help you set up the platform for local development or production deployment.

---

## 📋 Table of Contents

1. [Prerequisites](#prerequisites)
2. [Quick Start (Local Development)](#quick-start-local-development)
3. [Production Deployment](#production-deployment)
4. [Database Management](#database-management)
5. [Security Configuration](#security-configuration)
6. [Troubleshooting](#troubleshooting)

---

## 📋 Prerequisites

Before you begin, ensure you have:

- **Node.js** v14 or higher ([Download](https://nodejs.org/))
- **npm** (comes with Node.js)
- **Git** (optional, for version control)

---

## 🚀 Quick Start (Local Development)

### Step 1: Install Dependencies

```bash
# Install frontend dependencies
npm install

# Install backend dependencies
cd backend
npm install
```

### Step 2: Configure Environment Variables

```bash
# Copy the example environment file
cd backend
cp .env.example .env
```

**Generate a strong JWT secret:**

```bash
node generate-jwt-secret.js
```

Copy the generated secret and update your `backend/.env` file:

```env
PORT=5000
NODE_ENV=development
DATABASE_URL="file:./dev.db"
JWT_SECRET=your-generated-secret-here
```

### Step 3: Setup Database

```bash
# From the backend directory
npm run setup
```

This will:
- Generate Prisma Client
- Create local SQLite database (`dev.db`)
- Run all migrations

### Step 4: Start the Servers

**Terminal 1 - Backend:**
```bash
cd backend
npm run dev
```

You should see:
```
✅ Connected to SQLite
🚀 Server running on port 5000
📡 API available at http://localhost:5000/api
🗄️  Database: SQLite with Prisma ORM
🌍 Environment: development
```

**Terminal 2 - Frontend:**
```bash
# From the root directory
npm start
```

Frontend opens at: **http://localhost:3000**

### Step 5: Test the Application

1. Visit http://localhost:3000
2. Click "Sign Up" and create an account
3. Login with your credentials
4. Explore the platform!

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

### View Your Database

```bash
cd backend
npm run prisma:studio
```

Opens at: http://localhost:5555

You can:
- View all users and gigs
- Edit data directly
- Delete records
- See relationships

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

### Run Migrations

```bash
# Create a new migration
npm run prisma:migrate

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
3. Update `backend/.env`:
   ```
   DATABASE_URL="postgresql://..."
   ```
4. Run migrations:
   ```bash
   npm run prisma:migrate
   npm run prisma:generate
   ```

---

## 🔐 Security Configuration

### Generate Strong JWT Secret

**Method 1: Using Node.js**
```bash
cd backend
node generate-jwt-secret.js
```

**Method 2: Using Command Line**
```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

**Method 3: Online Generator**
Visit: https://www.grc.com/passwords.htm

### Security Best Practices

✅ **DO:**
- Use different JWT secrets for dev and production
- Store production secrets in environment variables
- Never commit `.env` files to Git
- Rotate secrets periodically
- Use HTTPS in production
- Enable CORS only for trusted domains

❌ **DON'T:**
- Use weak or predictable secrets
- Commit secrets to version control
- Share secrets in plain text
- Use the same secret across environments

### Environment Variables Checklist

**Development (.env):**
```env
PORT=5000
NODE_ENV=development
DATABASE_URL="file:./dev.db"
JWT_SECRET=dev-secret-at-least-32-chars
```

**Production (.env.production):**
```env
PORT=5000
NODE_ENV=production
DATABASE_URL="postgresql://..."
JWT_SECRET=strong-random-128-char-secret
```

---

## 🔍 Troubleshooting

### Backend Won't Start

**Issue:** "Cannot find module '@prisma/client'"
```bash
cd backend
npm run prisma:generate
```

**Issue:** "Port 5000 already in use"
```bash
# Windows
netstat -ano | findstr :5000
taskkill /PID <PID> /F

# Mac/Linux
lsof -ti:5000 | xargs kill -9
```

**Issue:** "Database connection error"
- Check if `DATABASE_URL` is correct in `.env`
- For SQLite: Ensure `backend/prisma/` directory exists
- For PostgreSQL: Verify connection string and network access

### Frontend Can't Connect to Backend

**Issue:** Network errors or CORS issues
- Ensure backend is running on port 5000
- Check browser console for errors
- Verify `API_URL` in `src/context/UserContext.js`
- Ensure CORS is enabled in `backend/server.js`

### Database Issues

**Issue:** "Database locked" (SQLite)
- Close Prisma Studio
- Stop the backend server
- Delete `backend/prisma/dev.db-journal`
- Restart

**Issue:** Migration failed
```bash
cd backend
# Delete migrations folder
rm -rf prisma/migrations  # Mac/Linux
rmdir /s prisma\migrations  # Windows

# Run fresh migration
npm run prisma:migrate
```

**Issue:** Need to reset database
```bash
cd backend
# SQLite
del prisma\dev.db  # Windows
rm prisma/dev.db   # Mac/Linux

# Then run setup again
npm run setup
```

### Registration/Login Fails

**Check:**
1. Backend terminal for error messages
2. Browser console (F12) for network errors
3. Database connection is successful
4. JWT_SECRET is set in `.env`
5. Email doesn't already exist (for registration)

---

## 📊 Useful Commands

### Backend Commands

```bash
# Start development server
npm run dev

# Start production server
npm start

# Setup database (first time)
npm run setup

# Generate Prisma Client
npm run prisma:generate

# Create migration
npm run prisma:migrate

# Open Prisma Studio
npm run prisma:studio

# Run tests
npm test
```

### Frontend Commands

```bash
# Start development server
npm start

# Build for production
npm run build

# Run tests
npm test
```

---

## 🎯 What's Included

Your KRE8 platform comes with:

✅ **Authentication System**
- User registration with 2-stage form
- Login with JWT tokens
- Password hashing with bcryptjs
- Protected routes

✅ **User Profiles**
- Editable profile information
- Skills and availability
- Social media links
- Portfolio URL

✅ **Gig System**
- Create and manage gigs
- Browse available gigs
- Save/bookmark gigs
- Filter by category
- View gig details

✅ **Modern UI/UX**
- Responsive design (mobile/tablet/desktop)
- Dark theme with green accents
- Toast notifications
- Smooth animations
- Professional styling

✅ **Developer Tools**
- Prisma Studio for database management
- Jest for testing
- Nodemon for hot reload
- Environment-based configuration

---

## 🚀 Next Steps

Now that your platform is set up, consider adding:

- **Profile pictures** - Image upload functionality
- **Messaging system** - Direct communication between users
- **Payment integration** - Stripe or PayPal
- **Email verification** - Verify user emails
- **Password reset** - Forgot password functionality
- **Reviews & ratings** - User feedback system
- **Advanced search** - Filter and search gigs
- **Analytics dashboard** - Platform statistics
- **Notifications** - Real-time updates

---

## 📞 Need Help?

If you encounter issues:

1. Check this guide's [Troubleshooting](#troubleshooting) section
2. Review error messages in:
   - Backend terminal
   - Browser console (F12)
   - Network tab (F12 → Network)
3. Verify both servers are running
4. Check database connection
5. Ensure environment variables are set correctly

---

## 📚 Additional Resources

- **Prisma Docs**: https://www.prisma.io/docs
- **Express.js Guide**: https://expressjs.com/
- **React Documentation**: https://react.dev/
- **JWT Best Practices**: https://jwt.io/introduction

---

**Happy coding! 🎉**

Built with ❤️ for the KRE8 community
