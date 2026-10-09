# KRE8 Backend API

Backend server for the KRE8 platform with PostgreSQL (Prisma).

## 🚀 Quick Start

### Prerequisites
- Node.js (v14 or higher)
- PostgreSQL database

### Installation

1. **Install dependencies:**
   ```bash
   cd backend
   npm install
   ```

2. **Configure environment:**
   ```bash
   cp .env.example .env
   ```
   Edit `.env` and update the values (especially `DATABASE_URL` and JWT secrets).

3. **Start the server:**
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
  "userType": "freelancer",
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

**Get own profile** (Requires Authentication)
```
GET /api/users/profile
Authorization: Bearer <token>
```

**Get public profile by username** (No auth required)
```
GET /api/users/:username
```
Returns a sanitized public profile (no email, phone, or password). Also accepts a user UUID if the username is not found. Suspended/inactive accounts return 404.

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

**List users** (for explore / browse creatives)
```
GET /api/users/all
```

### Health Check
```
GET /api/health
```

## 🔒 Security Features

- Password hashing with bcrypt
- JWT authentication
- CORS restricted to allowed origins
- Rate limiting
- Public profile endpoint strips sensitive fields
- Error handling

## 📝 Notes

- Passwords are automatically hashed before saving
- JWT tokens expire after 7 days
- Password, email, and phone are excluded from public profile responses
- All timestamps are in ISO format
