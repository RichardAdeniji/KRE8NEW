# PostgreSQL Setup Guide for KRE8

Your KRE8 platform now uses **PostgreSQL** with **Prisma ORM** - perfect for production deployment!

---

## 🎯 Why PostgreSQL?

✅ **Production-Ready** - Used by Instagram, Spotify, Netflix  
✅ **Easy Deployment** - Works with Render, Railway, Heroku, Vercel  
✅ **Free Hosting** - Many platforms offer free PostgreSQL  
✅ **Reliable** - ACID compliant, battle-tested  
✅ **Scalable** - Handles millions of users  

---

## 🚀 Quick Setup Options

### **Option 1: Render.com (Recommended - Easiest)**

1. Go to https://render.com and sign up (free)
2. Click "New +" → "PostgreSQL"
3. Name: `kre8-database`
4. Select **Free** plan
5. Click "Create Database"
6. Copy the **External Database URL**
7. Update `backend/.env`:
   ```
   DATABASE_URL="your-copied-url-here"
   ```

**Done!** Your database is ready in the cloud! ☁️

---

### **Option 2: Railway.app (Also Easy)**

1. Go to https://railway.app and sign up
2. Click "New Project" → "Provision PostgreSQL"
3. Click on PostgreSQL service
4. Go to "Connect" tab
5. Copy the **DATABASE_URL**
6. Update `backend/.env`:
   ```
   DATABASE_URL="your-copied-url-here"
   ```

**Done!** Database ready! 🚂

---

### **Option 3: Supabase (Free + Bonus Features)**

1. Go to https://supabase.com and sign up
2. Create a new project
3. Go to "Settings" → "Database"
4. Copy the **Connection String** (URI format)
5. Update `backend/.env`:
   ```
   DATABASE_URL="your-connection-string"
   ```

**Bonus:** Supabase also gives you authentication, storage, and real-time features!

---

### **Option 4: Local PostgreSQL (For Development)**

**Windows:**
1. Download from https://www.postgresql.org/download/windows/
2. Install with default settings
3. Remember the password you set for `postgres` user
4. Database URL is already set in `.env`:
   ```
   DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/kre8_db"
   ```

**Mac:**
```bash
brew install postgresql
brew services start postgresql
```

**Linux:**
```bash
sudo apt-get install postgresql
sudo service postgresql start
```

---

## 📦 Installation Steps

### Step 1: Install Dependencies

```bash
cd backend
npm install
```

This installs:
- `@prisma/client` - Database client
- `prisma` - Database toolkit
- All other dependencies

### Step 2: Generate Prisma Client

```bash
npm run prisma:generate
```

This creates the database client based on your schema.

### Step 3: Run Database Migration

```bash
npm run prisma:migrate
```

This creates the `users` table in your database.

When prompted for migration name, type: `init`

### Step 4: Start the Server

```bash
npm run dev
```

You should see:
```
✅ Connected to PostgreSQL
🚀 Server running on port 5000
🗄️  Database: PostgreSQL with Prisma ORM
```

---

## 🗄️ Database Schema

Your database has one table: `users`

```sql
CREATE TABLE users (
  id              UUID PRIMARY KEY,
  full_name       TEXT NOT NULL,
  email           TEXT UNIQUE NOT NULL,
  phone_number    TEXT NOT NULL,
  password        TEXT NOT NULL,
  user_type       TEXT NOT NULL,  -- 'entrepreneur' or 'professional'
  primary_skill   TEXT NOT NULL,
  secondary_skill TEXT NOT NULL,
  agree_to_terms  BOOLEAN DEFAULT true,
  created_at      TIMESTAMP DEFAULT NOW(),
  updated_at      TIMESTAMP DEFAULT NOW()
);
```

---

## 🎨 Prisma Studio (Database GUI)

Want to see your data visually?

```bash
npm run prisma:studio
```

Opens a web interface at http://localhost:5555 where you can:
- View all users
- Edit data
- Run queries
- See relationships

---

## 🚀 Deployment Guide

### Deploy to Render.com (Free)

1. **Create Database** (as shown in Option 1 above)

2. **Deploy Backend:**
   - Push code to GitHub
   - Go to Render.com → "New +" → "Web Service"
   - Connect your GitHub repo
   - Select `backend` folder
   - Build Command: `npm install && npx prisma generate && npx prisma migrate deploy`
   - Start Command: `npm start`
   - Add Environment Variable:
     - Key: `DATABASE_URL`
     - Value: Your database URL from step 1

3. **Deploy Frontend:**
   - Go to Render.com → "New +" → "Static Site"
   - Connect your GitHub repo
   - Build Command: `npm install && npm run build`
   - Publish Directory: `build`

**Done!** Your app is live! 🎉

---

## 🔍 Troubleshooting

### "Can't reach database server"
- Check if DATABASE_URL is correct
- For cloud databases, check if IP whitelist is set to allow all IPs
- For local, ensure PostgreSQL is running

### "Prisma Client not generated"
- Run: `npm run prisma:generate`

### "Migration failed"
- Delete `prisma/migrations` folder
- Run: `npm run prisma:migrate` again

### "Port 5432 already in use"
- Another PostgreSQL instance is running
- Change port in DATABASE_URL or stop other instance

---

## 📊 Useful Commands

```bash
# Generate Prisma Client
npm run prisma:generate

# Create new migration
npm run prisma:migrate

# Open Prisma Studio
npm run prisma:studio

# Reset database (WARNING: Deletes all data!)
npx prisma migrate reset

# View database schema
npx prisma db pull
```

---

## ✨ What's Different from MongoDB?

| Feature | MongoDB | PostgreSQL |
|---------|---------|------------|
| Type | NoSQL | SQL (Relational) |
| Schema | Flexible | Strict |
| Queries | JavaScript-like | SQL |
| Deployment | Atlas | Render/Railway/etc |
| ORM | Mongoose | Prisma |

**For KRE8:** PostgreSQL is better because:
- ✅ Easier deployment
- ✅ More hosting options
- ✅ Better for structured data (users, gigs, etc.)
- ✅ Industry standard

---

## 🎯 Next Steps

1. Choose a database option (Render recommended)
2. Get your DATABASE_URL
3. Update `.env` file
4. Run migrations
5. Test registration and login
6. Deploy to production!

---

## 💡 Pro Tips

- **Free Tiers:**
  - Render: 90 days free, then $7/month
  - Railway: $5 free credit/month
  - Supabase: 500MB free forever

- **Best for Production:** Render or Railway

- **Best for Development:** Local PostgreSQL or Supabase

---

Need help? Check the error messages in the terminal - they're usually very helpful! 🚀
