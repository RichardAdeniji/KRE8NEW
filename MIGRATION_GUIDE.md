# 🔄 Database Migration Guide

This guide helps you manage database migrations and updates for the KRE8 platform.

---

## 📋 Quick Reference

### Common Migration Tasks

```bash
# Setup database (first time)
cd backend
npm run setup

# Create new migration
npm run prisma:migrate

# View database
npm run prisma:studio

# Reset database (deletes all data!)
npx prisma migrate reset
```

---

## 🆕 Adding New Fields to User Model

### Example: Adding Profile Fields

The Edit Profile feature added these fields:
- `location` - User's location
- `bio` - User's bio/about me
- `hourlyRate` - Hourly rate for professionals
- `additionalSkills` - Additional skills
- `instagram` - Instagram username
- `twitter` - Twitter username
- `portfolio` - Portfolio URL
- `availability` - Availability status

### Steps to Add New Fields

**1. Update Prisma Schema**

Edit `backend/prisma/schema.prisma`:

```prisma
model User {
  // ... existing fields ...
  
  // Add your new fields
  newField1    String?
  newField2    Int?
  
  // ... rest of model ...
}
```

**2. Create Migration**

```bash
cd backend
npx prisma migrate dev --name add_new_fields
```

**3. Generate Prisma Client**

```bash
npx prisma generate
```

**4. Update Backend Routes**

Update `backend/routes/users.js` to handle new fields:

```javascript
// In PUT /profile endpoint
const { newField1, newField2 } = req.body;

const updatedUser = await prisma.user.update({
  where: { id: req.user.id },
  data: {
    newField1,
    newField2,
    // ... other fields
  }
});
```

**5. Update Frontend**

Update profile forms to include new fields.

**6. Restart Server**

```bash
npm run dev
```

---

## 🔄 Migration Scenarios

### Scenario 1: Fresh Installation

```bash
cd backend
npm install
npm run setup
npm run dev
```

### Scenario 2: Pulling Latest Code

```bash
git pull origin main
cd backend
npm install
npx prisma migrate deploy  # Apply migrations
npx prisma generate        # Regenerate client
npm run dev
```

### Scenario 3: Migration Failed

```bash
cd backend

# Option A: Reset and retry
npx prisma migrate reset
npm run setup

# Option B: Delete migrations and start fresh
rm -rf prisma/migrations  # Mac/Linux
rmdir /s prisma\migrations  # Windows
npx prisma migrate dev --name init
npx prisma generate
```

### Scenario 4: Switch Database (SQLite → PostgreSQL)

**1. Get PostgreSQL connection string**

From Render, Railway, or Supabase.

**2. Update schema**

Edit `backend/prisma/schema.prisma`:

```prisma
datasource db {
  provider = "postgresql"  // Changed from "sqlite"
  url      = env("DATABASE_URL")
}
```

**3. Update .env**

```env
DATABASE_URL="postgresql://user:pass@host:5432/db"
```

**4. Run migrations**

```bash
npx prisma migrate dev
npx prisma generate
```

**5. Restart server**

```bash
npm run dev
```

---

## 🗄️ Database Schema

### Current Schema (v1.0)

**Users Table:**
```sql
CREATE TABLE users (
  id                TEXT PRIMARY KEY,
  fullName          TEXT NOT NULL,
  username          TEXT UNIQUE NOT NULL,
  email             TEXT UNIQUE NOT NULL,
  phoneNumber       TEXT NOT NULL,
  password          TEXT NOT NULL,
  userType          TEXT NOT NULL,
  primarySkill      TEXT NOT NULL,
  secondarySkill    TEXT NOT NULL,
  agreeToTerms      INTEGER DEFAULT 1,
  location          TEXT,
  bio               TEXT,
  hourlyRate        TEXT,
  additionalSkills  TEXT,
  instagram         TEXT,
  twitter           TEXT,
  portfolio         TEXT,
  availability      TEXT DEFAULT 'available',
  createdAt         DATETIME DEFAULT CURRENT_TIMESTAMP,
  updatedAt         DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

**Gigs Table:**
```sql
CREATE TABLE gigs (
  id            TEXT PRIMARY KEY,
  title         TEXT NOT NULL,
  description   TEXT NOT NULL,
  category      TEXT NOT NULL,
  price         REAL NOT NULL,
  deliveryTime  INTEGER NOT NULL,
  requirements  TEXT,
  status        TEXT DEFAULT 'active',
  createdById   TEXT NOT NULL,
  createdAt     DATETIME DEFAULT CURRENT_TIMESTAMP,
  updatedAt     DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (createdById) REFERENCES users(id)
);
```

**SavedGigs Table:**
```sql
CREATE TABLE saved_gigs (
  id        TEXT PRIMARY KEY,
  userId    TEXT NOT NULL,
  gigId     TEXT NOT NULL,
  createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
  updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(userId, gigId),
  FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (gigId) REFERENCES gigs(id) ON DELETE CASCADE
);
```

---

## 🐛 Troubleshooting

### "Cannot find module '@prisma/client'"

```bash
cd backend
npm run prisma:generate
```

### "Database locked" (SQLite only)

```bash
# Close Prisma Studio
# Stop backend server
# Delete journal file
del prisma\dev.db-journal  # Windows
rm prisma/dev.db-journal   # Mac/Linux
# Restart
```

### "Migration failed: unique constraint"

This happens when trying to add a unique field to a table with existing data.

**Solution:**
```bash
# Reset database (WARNING: Deletes data!)
npx prisma migrate reset

# Or manually fix in Prisma Studio
npm run prisma:studio
```

### "Schema drift detected"

Your database schema doesn't match your Prisma schema.

```bash
# Pull current database schema
npx prisma db pull

# Or push Prisma schema to database
npx prisma db push
```

---

## 📊 Migration History

### Migration 1: Initial Setup
- Created users table
- Basic authentication fields

### Migration 2: Add Username
- Added unique username field
- Required for profile URLs

### Migration 3: Add Profile Fields
- location, bio, hourlyRate
- additionalSkills
- Social media links
- availability status

### Migration 4: Add Gigs System
- Created gigs table
- Foreign key to users

### Migration 5: Add Saved Gigs
- Created saved_gigs junction table
- Many-to-many relationship

---

## 🔮 Future Migrations

Planned features requiring migrations:

### Phase 1: Enhanced Profiles
- Profile pictures (image URLs)
- Cover photos
- Verification badges

### Phase 2: Messaging
- Messages table
- Conversations table
- Read receipts

### Phase 3: Reviews & Ratings
- Reviews table
- Ratings (1-5 stars)
- Review responses

### Phase 4: Payments
- Transactions table
- Payment methods
- Invoices

---

## 📝 Best Practices

### Before Creating a Migration

1. **Backup your database**
   ```bash
   # SQLite
   cp prisma/dev.db prisma/dev.db.backup
   ```

2. **Test in development first**
   - Never test migrations in production
   - Use a separate test database

3. **Name migrations descriptively**
   ```bash
   npx prisma migrate dev --name add_user_verification
   ```

### After Creating a Migration

1. **Commit migration files**
   ```bash
   git add prisma/migrations
   git commit -m "Add user verification migration"
   ```

2. **Update documentation**
   - Document new fields
   - Update API documentation

3. **Test thoroughly**
   - Test all affected endpoints
   - Verify data integrity

---

## 🚀 Production Migrations

### Deploying Migrations to Production

**1. Test locally**
```bash
npm run prisma:migrate
```

**2. Commit and push**
```bash
git add prisma/migrations
git commit -m "Add new migration"
git push origin main
```

**3. Deploy to production**

**Render.com:**
- Migrations run automatically on deploy
- Build command includes: `npx prisma migrate deploy`

**Manual deployment:**
```bash
# SSH into production server
cd backend
git pull
npx prisma migrate deploy
npx prisma generate
pm2 restart kre8-backend
```

### Zero-Downtime Migrations

For critical production systems:

1. **Backward compatible changes first**
   - Add new optional fields
   - Don't remove fields yet

2. **Deploy code**
   - Update application to use new fields

3. **Remove old fields later**
   - After confirming new code works
   - In a separate migration

---

## 📞 Need Help?

If migrations fail:

1. Check error messages carefully
2. Review Prisma documentation
3. Check database logs
4. Verify DATABASE_URL is correct
5. Ensure database is accessible

---

**Remember: Always backup before migrating!**
