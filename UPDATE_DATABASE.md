# Update Database for Edit Profile Feature

## 🔄 Database Migration Required

The Edit Profile feature adds new fields to the User model. You need to run a migration to update your database.

## 📝 Steps to Update:

### 1. Stop the Backend Server
Press `Ctrl+C` in the terminal running the backend

### 2. Run Migration
```bash
cd backend
npx prisma migrate dev --name add_profile_fields
```

### 3. Generate Prisma Client
```bash
npx prisma generate
```

### 4. Restart Backend Server
```bash
npm run dev
```

## ✨ New Profile Fields Added:

- `location` - User's location (e.g., "Lagos, Nigeria")
- `bio` - User's bio/about me text
- `hourlyRate` - Hourly rate for professionals
- `additionalSkills` - Comma-separated additional skills
- `instagram` - Instagram username
- `twitter` - Twitter username
- `portfolio` - Portfolio URL
- `availability` - Availability status (available/busy/unavailable)

## 🎯 After Migration:

All existing users will have these fields set to `null` by default. Users can fill them in using the "Edit Profile" button!

## ⚠️ Troubleshooting:

If you get an error:
1. Delete `backend/prisma/dev.db`
2. Delete `backend/prisma/migrations` folder
3. Run: `npx prisma migrate dev --name init`
4. Run: `npx prisma generate`

This will create a fresh database with all fields.
