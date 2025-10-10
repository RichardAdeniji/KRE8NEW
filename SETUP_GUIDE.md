# KRE8 Platform - Complete Setup Guide

## 🚀 Getting Started with Server-Side Database

Your KRE8 platform now has a complete backend API with MongoDB database! Data is stored on the server and accessible across all devices.

---

## 📋 Prerequisites

1. **Node.js** - Download from https://nodejs.org/ (v14 or higher)
2. **MongoDB** - Choose one option:
   - **Option A: MongoDB Atlas (Cloud - Recommended)** - Free, no installation needed
   - **Option B: Local MongoDB** - Install locally

---

## 🔧 Setup Instructions

### Step 1: Install Backend Dependencies

```bash
cd backend
npm install
```

### Step 2: Set Up MongoDB

#### **Option A: MongoDB Atlas (Cloud - Recommended)**

1. Go to https://www.mongodb.com/cloud/atlas
2. Click "Try Free" and create an account
3. Create a new cluster (select Free tier)
4. Click "Connect" on your cluster
5. Choose "Connect your application"
6. Copy the connection string
7. Update `backend/.env` file:
   ```
   MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/kre8_db?retryWrites=true&w=majority
   ```
   (Replace username, password, and cluster with your values)

#### **Option B: Local MongoDB**

1. Download MongoDB from https://www.mongodb.com/try/download/community
2. Install and start MongoDB service
3. The default connection string in `.env` should work:
   ```
   MONGODB_URI=mongodb://localhost:27017/kre8_db
   ```

### Step 3: Start the Backend Server

```bash
cd backend
npm run dev
```

You should see:
```
✅ Connected to MongoDB
🚀 Server running on port 5000
📡 API available at http://localhost:5000/api
```

### Step 4: Start the Frontend

Open a **new terminal** and run:

```bash
cd ..
npm start
```

The React app will open at http://localhost:3000

---

## ✅ Testing the Setup

1. **Test Backend Health:**
   Open http://localhost:5000/api/health in your browser
   
   You should see:
   ```json
   {
     "status": "OK",
     "message": "KRE8 API Server is running",
     "timestamp": "..."
   }
   ```

2. **Test Registration:**
   - Go to http://localhost:3000
   - Click "Sign Up"
   - Fill out the 2-stage form
   - Submit
   - You should be redirected to your profile!

3. **Test Login:**
   - Logout from profile page
   - Click "Login"
   - Enter your credentials
   - You should be logged in and see your profile!

---

## 🗄️ How It Works

### Data Flow:

1. **Sign Up:**
   ```
   Frontend → POST /api/auth/register → MongoDB → JWT Token → Profile Page
   ```

2. **Login:**
   ```
   Frontend → POST /api/auth/login → MongoDB → JWT Token → Profile Page
   ```

3. **View Profile:**
   ```
   Frontend → GET /api/users/profile (with token) → MongoDB → User Data
   ```

### Security Features:

- ✅ Passwords are hashed with bcrypt (never stored in plain text)
- ✅ JWT tokens for authentication
- ✅ Tokens stored in localStorage
- ✅ Protected API routes
- ✅ CORS enabled for frontend communication

---

## 📁 Project Structure

```
kre8_v1/
├── backend/                 # Backend API Server
│   ├── models/             # MongoDB models
│   │   └── User.js         # User schema
│   ├── routes/             # API routes
│   │   ├── auth.js         # Registration & Login
│   │   └── users.js        # User profile endpoints
│   ├── .env                # Environment variables
│   ├── server.js           # Main server file
│   └── package.json        # Backend dependencies
│
├── src/                    # Frontend React App
│   ├── context/
│   │   └── UserContext.js  # API integration
│   ├── pages/
│   │   ├── SignUp.js       # Registration form
│   │   ├── Login.js        # Login form
│   │   └── Profile.js      # User profile
│   └── ...
│
└── package.json            # Frontend dependencies
```

---

## 🔍 Troubleshooting

### Backend won't start:
- Check if MongoDB is running
- Verify `.env` file exists and has correct values
- Make sure port 5000 is not in use

### Frontend can't connect to backend:
- Ensure backend is running on port 5000
- Check browser console for CORS errors
- Verify API_URL in UserContext.js is correct

### Registration fails:
- Check backend terminal for error messages
- Verify MongoDB connection is successful
- Check if email already exists in database

---

## 🎯 Next Steps

Your platform is now ready with:
- ✅ Server-side database (MongoDB)
- ✅ User registration & authentication
- ✅ Secure password storage
- ✅ Profile management
- ✅ Cross-device data access

**Ready to add more features?**
- Add password reset functionality
- Implement email verification
- Add profile picture upload
- Create gig posting system
- Add search and filtering

---

## 📞 Need Help?

If you encounter any issues:
1. Check the backend terminal for error messages
2. Check the browser console for frontend errors
3. Verify both servers are running
4. Make sure MongoDB is connected

Happy coding! 🚀
