# KRE8 - Local Development Setup

## 🎉 Good News!

Your database is now **SQLite** - it works locally with **ZERO installation**!

- ✅ No PostgreSQL installation needed
- ✅ No cloud setup required
- ✅ Database file stored locally
- ✅ Perfect for development
- ✅ Easy to switch to PostgreSQL for production

---

## 🚀 Quick Start (3 Steps!)

### Step 1: Setup Database

```bash
cd backend
npm run setup
```

This will:
- Generate Prisma Client
- Create local database file (`dev.db`)
- Run migrations

### Step 2: Start Backend

```bash
npm run dev
```

You should see:
```
✅ Connected to SQLite
🚀 Server running on port 5000
🗄️  Database: SQLite (Local)
```

### Step 3: Start Frontend

Open a **new terminal**:

```bash
cd ..
npm start
```

Frontend opens at: http://localhost:3000

---

## ✅ Test It Out!

1. Go to http://localhost:3000
2. Click "Sign Up"
3. Fill out the form
4. Submit!
5. Your data is saved to `backend/dev.db`

---

## 🗄️ View Your Database

Want to see your data?

```bash
cd backend
npm run prisma:studio
```

Opens at: http://localhost:5555

You can:
- View all users
- Edit data directly
- See timestamps
- Delete records

---

## 📁 Where is the Database?

Your database is a single file:
```
backend/dev.db
```

- You can backup this file
- You can delete it to start fresh
- It's automatically created when you run setup

---

## 🔄 Reset Database

Want to start fresh?

```bash
cd backend
# Delete the database file
del dev.db  # Windows
# or
rm dev.db   # Mac/Linux

# Run setup again
npm run setup
```

---

## 🚀 Deploy to Production

When ready to deploy:

1. **Get PostgreSQL database** (Render, Railway, Supabase)
2. **Update** `backend/prisma/schema.prisma`:
   ```prisma
   datasource db {
     provider = "postgresql"  // Change from "sqlite"
     url      = env("DATABASE_URL")
   }
   ```
3. **Update** `.env`:
   ```
   DATABASE_URL="postgresql://..."
   ```
4. **Run migrations**:
   ```bash
   npm run prisma:migrate
   ```

---

## 📊 Database Schema

```
users table:
  - id (UUID)
  - fullName
  - email (unique)
  - phoneNumber
  - password (hashed)
  - userType (entrepreneur/professional)
  - primarySkill
  - secondarySkill
  - agreeToTerms
  - createdAt
  - updatedAt
```

---

## 🛠️ Useful Commands

```bash
# Setup database
npm run setup

# Start development server
npm run dev

# View database
npm run prisma:studio

# Generate Prisma Client
npm run prisma:generate

# Create new migration
npm run prisma:migrate
```

---

## ❓ Troubleshooting

### "Cannot find module '@prisma/client'"
```bash
npm run prisma:generate
```

### "Database locked"
- Close Prisma Studio
- Stop the backend server
- Try again

### "EPERM: operation not permitted"
- Close all terminals
- Delete `node_modules/.prisma` folder
- Run `npm run setup` again

---

## ✨ Advantages of SQLite for Development

✅ **No Installation** - Works immediately  
✅ **Fast** - Perfect for development  
✅ **Simple** - Just a file  
✅ **Portable** - Easy to backup/share  
✅ **Same API** - Switch to PostgreSQL anytime  

---

## 🎯 Current Status

- ✅ Backend: Ready
- ✅ Frontend: Ready
- ✅ Database: SQLite (Local)
- ✅ Authentication: Working
- ✅ User Registration: Working
- ✅ User Login: Working
- ✅ Profile Page: Working

---

## 🚀 You're All Set!

Run these commands to start:

```bash
# Terminal 1 - Backend
cd backend
npm run setup  # First time only
npm run dev

# Terminal 2 - Frontend
npm start
```

Then visit: http://localhost:3000

Happy coding! 🎉
