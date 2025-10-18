# Render Deployment Guide for KRE8 Backend

## Prerequisites
- PostgreSQL database on Render
- Environment variables configured

## Environment Variables Required
Set these in your Render service environment variables:

```bash
DATABASE_URL=postgresql://kre8db_jebu_user:uzG5LGLHgH0odmCM7ldltOmDmsLWYy7M@dpg-d3no5o7diees73dsve5g-a.oregon-postgres.render.com/kre8db_jebu
NODE_ENV=production
JWT_SECRET=your-super-secret-jwt-key-here
SESSION_SECRET=your-super-secret-session-key-here
```

## Build Command
```bash
cd backend && npm run build
```

## Start Command
```bash
cd backend && npm start
```

## Database Setup Steps

### 1. First Deployment
If this is your first deployment, you need to run migrations manually:

1. Connect to your Render PostgreSQL database using a database client
2. Run the following SQL commands to create the initial tables:

```sql
-- Create users table
CREATE TABLE "users" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "fullName" TEXT NOT NULL,
    "username" TEXT NOT NULL UNIQUE,
    "email" TEXT NOT NULL UNIQUE,
    "phoneNumber" TEXT,
    "password" TEXT,
    "userType" TEXT,
    "primarySkill" TEXT,
    "secondarySkill" TEXT,
    "agreeToTerms" BOOLEAN NOT NULL DEFAULT false,
    "profileComplete" BOOLEAN NOT NULL DEFAULT false,
    "googleId" TEXT UNIQUE,
    "location" TEXT,
    "bio" TEXT,
    "hourlyRate" TEXT,
    "additionalSkills" TEXT,
    "instagram" TEXT,
    "twitter" TEXT,
    "portfolio" TEXT,
    "availability" TEXT DEFAULT 'available',
    "role" TEXT NOT NULL DEFAULT 'user',
    "status" TEXT NOT NULL DEFAULT 'active',
    "suspensionReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL
);

-- Create gigs table
CREATE TABLE "gigs" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "price" DOUBLE PRECISION NOT NULL,
    "deliveryTime" INTEGER NOT NULL,
    "requirements" TEXT,
    "skills" TEXT,
    "priceRange" TEXT,
    "negotiable" BOOLEAN NOT NULL DEFAULT false,
    "location" TEXT,
    "workArrangement" TEXT,
    "status" TEXT NOT NULL DEFAULT 'active',
    "adminNotes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdById" TEXT NOT NULL,
    FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- Create other tables...
-- (Add remaining table creation SQL here)
```

### 2. Alternative: Use Prisma Studio
1. Install Prisma Studio locally
2. Connect to your production database
3. Run `npx prisma db push` to sync the schema

### 3. Create Admin User
After the database is set up, create an admin user:

```sql
INSERT INTO "users" (
    "id", "fullName", "username", "email", "password", 
    "userType", "primarySkill", "secondarySkill", 
    "role", "status", "profileComplete", "bio"
) VALUES (
    'admin-user-id', 'Admin User', 'admin', 'admin@kre8.com', 
    '$2a$10$hashedpassword', 'professional', 'Platform Administration', 
    'System Management', 'admin', 'active', true, 
    'Platform administrator'
);
```

## Troubleshooting

### Permission Denied Error
If you get "Permission denied" when running Prisma commands:
1. Make sure Prisma is installed as a dependency (not devDependency)
2. Use `npx prisma` instead of `prisma` in commands
3. Check that the build command runs migrations before starting the server

### Database Connection Issues
1. Verify DATABASE_URL is correct
2. Check that the PostgreSQL service is running
3. Ensure the database exists and is accessible

### Migration Issues
1. Run migrations manually using a database client
2. Use `prisma db push` instead of `prisma migrate deploy`
3. Check that all required tables exist

## Monitoring
- Check Render logs for any database connection errors
- Monitor the health endpoint: `/api/health`
- Verify admin functionality at `/admin`

## Security Notes
- Never commit real JWT secrets to version control
- Use strong, unique secrets for production
- Regularly rotate secrets
- Monitor for unauthorized access attempts
