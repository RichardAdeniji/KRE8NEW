# How to Set JWT_SECRET - Complete Guide

## Quick Start

### Step 1: Generate a Secure JWT Secret

You have **3 options** to generate a secure JWT secret:

#### Option 1: Use the Built-in Script (Recommended)
```bash
cd backend
node generate-jwt-secret.js
```

This will output a secure 128-character secret that you can copy.

#### Option 2: Use Node.js Command
```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

#### Option 3: Use OpenSSL (if installed)
```bash
openssl rand -hex 64
```

All three methods will generate a secure random string suitable for production use.

---

## Step 2: Set JWT_SECRET in Render (Production)

### For Render.com Deployment:

1. **Log into Render Dashboard**
   - Go to [https://dashboard.render.com](https://dashboard.render.com)
   - Sign in to your account

2. **Navigate to Your Backend Service**
   - Click on your backend service (likely named `kre8-backend` or similar)
   - Or go to: Services → Select your backend service

3. **Open Environment Variables**
   - Click on the **"Environment"** tab in the left sidebar
   - You'll see a list of current environment variables

4. **Add JWT_SECRET**
   - Click the **"+ Add Environment Variable"** button
   - **Key:** `JWT_SECRET`
   - **Value:** Paste the secret you generated in Step 1
   - Click **"Save Changes"**

5. **Redeploy** (Automatic)
   - Render will automatically trigger a new deployment when you save environment variables
   - Wait for the deployment to complete (usually 2-5 minutes)

6. **Verify**
   - Check the deployment logs
   - You should see: `JWT_SECRET: 'SET'` in the environment check
   - No error messages about missing JWT_SECRET

---

## Step 3: Set JWT_SECRET for Local Development

### Create/Update `backend/.env` file:

1. **Navigate to backend folder:**
   ```bash
   cd backend
   ```

2. **Check if `.env` file exists:**
   ```bash
   # Windows
   dir .env
   
   # Mac/Linux
   ls -la .env
   ```

3. **Create or edit `.env` file:**
   ```bash
   # If file doesn't exist, copy from example
   copy env.example .env   # Windows
   cp env.example .env     # Mac/Linux
   ```

4. **Add JWT_SECRET to `.env`:**
   Open `backend/.env` in a text editor and add:
   ```env
   JWT_SECRET=your-generated-secret-here
   ```
   
   **Example:**
   ```env
   DATABASE_URL="file:./dev.db"
   JWT_SECRET=a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6q7r8s9t0u1v2w3x4y5z6a7b8c9d0e1f2g3h4i5j6k7l8m9n0o1p2q3r4s5t6u7v8w9x0y1z2
   NODE_ENV=development
   ```

5. **Save the file** - The `.env` file is already in `.gitignore`, so it won't be committed.

---

## Step 4: Verify It's Working

### Check Backend Logs:

When you start your backend server, you should see:

**✅ Success:**
```
Environment variables check: {
  ...
  JWT_SECRET: 'SET'
}
🚀 Server running on port 5000
```

**❌ Failure (Production):**
```
Error: JWT_SECRET environment variable is required in production
```

**⚠️ Warning (Development):**
```
⚠️  WARNING: JWT_SECRET not set, using default (NOT SECURE FOR PRODUCTION)
```

---

## Security Best Practices

### ✅ DO:
- ✅ Use a **different** JWT_SECRET for development and production
- ✅ Generate secrets that are **at least 64 bytes** (128 hex characters)
- ✅ Store secrets in environment variables, **never in code**
- ✅ Rotate secrets periodically (every 90 days recommended)
- ✅ Use the `.env` file for local development (already in `.gitignore`)

### ❌ DON'T:
- ❌ Commit `.env` files to Git (already in `.gitignore`)
- ❌ Share secrets via email, chat, or documentation
- ❌ Use weak or predictable secrets like "secret123" or "jwt-secret"
- ❌ Reuse the same secret across different environments

---

## Troubleshooting

### Problem: "JWT_SECRET environment variable is required in production"

**Solution:**
1. Make sure you added `JWT_SECRET` in Render's Environment tab
2. Verify you saved the changes
3. Wait for the deployment to complete
4. Check that the variable name is exactly `JWT_SECRET` (case-sensitive)

### Problem: "Invalid or expired token" errors

**Possible Causes:**
1. JWT_SECRET was changed - users need to log in again
2. Token was signed with a different secret
3. Clock skew between servers

**Solution:**
- Clear localStorage tokens in the frontend
- Have users log in again

### Problem: Can't find `.env` file locally

**Solution:**
1. Make sure you're in the `backend` directory
2. Create it manually: `touch .env` (Mac/Linux) or create a new file named `.env` (Windows)
3. Copy content from `env.example` and update with your values

---

## Example: Complete Setup

### 1. Generate Secret:
```bash
cd backend
node generate-jwt-secret.js
```

**Output:**
```
🔐 KRE8 JWT Secret Generator

Generating cryptographically secure random secret...

✅ Generated JWT Secret:

a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6q7r8s9t0u1v2w3x4y5z6a7b8c9d0e1f2g3h4i5j6k7l8m9n0o1p2q3r4s5t6u7v8w9x0y1z2

📋 Copy the above secret and add it to your backend/.env file:
   JWT_SECRET=a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6q7r8s9t0u1v2w3x4y5z6a7b8c9d0e1f2g3h4i5j6k7l8m9n0o1p2q3r4s5t6u7v8w9x0y1z2
```

### 2. Add to Render:
- Go to Render Dashboard
- Your Backend Service → Environment tab
- Add: `JWT_SECRET` = `a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6q7r8s9t0u1v2w3x4y5z6a7b8c9d0e1f2g3h4i5j6k7l8m9n0o1p2q3r4s5t6u7v8w9x0y1z2`
- Save

### 3. Add to Local `.env`:
```env
JWT_SECRET=a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6q7r8s9t0u1v2w3x4y5z6a7b8c9d0e1f2g3h4i5j6k7l8m9n0o1p2q3r4s5t6u7v8w9x0y1z2
```

---

## Quick Reference

| Environment | Where to Set | File/Platform |
|------------|--------------|---------------|
| **Production** | Render Dashboard | Environment Variables |
| **Development** | `backend/.env` | Local file (gitignored) |

---

**Need Help?** Check the deployment logs in Render or your local terminal for specific error messages.

