# KRE8 Backend API

Backend server for the KRE8 platform with MongoDB database.

## 🚀 Quick Start

### Prerequisites
- Node.js (v14 or higher)
- MongoDB (local or MongoDB Atlas account)

### Installation

1. **Install dependencies:**
   ```bash
   cd backend
   npm install
   ```

2. **Set up MongoDB:**
   
   **Option A: Local MongoDB**
   - Install MongoDB from https://www.mongodb.com/try/download/community
   - Start MongoDB service
   
   **Option B: MongoDB Atlas (Cloud - Recommended)**
   - Go to https://www.mongodb.com/cloud/atlas
   - Create a free account
   - Create a new cluster
   - Get your connection string
   - Update `.env` file with your connection string

3. **Configure environment:**
   ```bash
   cp .env.example .env
   ```
   Edit `.env` and update the values

4. **Start the server:**
   ```bash
   npm run dev
   ```

Server will run on `http://localhost:5000`

## 📡 API Endpoints

### Authentication

**Register User**
```
POST /api/auth/register
Content-Type: application/json

{
  "fullName": "John Doe",
  "email": "john@example.com",
  "phoneNumber": "+1234567890",
  "password": "password123",
  "userType": "entrepreneur",
  "primarySkill": "Web Development",
  "secondarySkill": "UI/UX Design",
  "agreeToTerms": true
}
```

**Login**
```
POST /api/auth/login
Content-Type: application/json

{
  "email": "john@example.com",
  "password": "password123"
}
```

### User Profile

**Get Profile** (Requires Authentication)
```
GET /api/users/profile
Authorization: Bearer <token>
```

**Update Profile** (Requires Authentication)
```
PUT /api/users/profile
Authorization: Bearer <token>
Content-Type: application/json

{
  "fullName": "John Updated",
  "phoneNumber": "+0987654321",
  "primarySkill": "Mobile Development",
  "secondarySkill": "Cloud Architecture"
}
```

### Health Check
```
GET /api/health
```

## 🗄️ Database Schema

### User Model
```javascript
{
  fullName: String (required),
  email: String (required, unique),
  phoneNumber: String (required),
  password: String (required, hashed),
  userType: String (entrepreneur/professional),
  primarySkill: String (required),
  secondarySkill: String (required),
  agreeToTerms: Boolean (required),
  createdAt: Date,
  updatedAt: Date
}
```

## 🔒 Security Features

- Password hashing with bcrypt
- JWT authentication
- CORS enabled
- Input validation
- Error handling

## 📝 Notes

- Passwords are automatically hashed before saving
- JWT tokens expire after 7 days
- Password field is excluded from API responses
- All timestamps are in ISO format
