# Google OAuth Setup Guide

Follow these steps to set up Google Sign-In for your KRE8 application:

## 1. Create Google Cloud Project

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Enable the Google+ API or Google People API (for profile information)

## 2. Create OAuth Credentials

1. In the Google Cloud Console, go to **APIs & Services** > **Credentials**
2. Click **Create Credentials** > **OAuth client ID**
3. Select **Web application** as the application type
4. Add the following authorized redirect URIs:
   - Development: `http://localhost:5000/api/auth/google/callback`
   - Production: `https://your-backend-url.com/api/auth/google/callback`
5. Add authorized JavaScript origins:
   - Development: `http://localhost:3000`
   - Production: `https://your-frontend-url.com`
6. Save and copy your **Client ID** and **Client Secret**

## 3. Configure Environment Variables

Create a `.env` file in the backend directory with the following:

```bash
# Copy from .env.example and add your Google credentials
cp .env.example .env
```

Then update the `.env` file with your Google OAuth credentials:

```bash
GOOGLE_CLIENT_ID=your-actual-google-client-id
GOOGLE_CLIENT_SECRET=your-actual-google-client-secret
GOOGLE_CALLBACK_URL=http://localhost:5000/api/auth/google/callback
FRONTEND_URL=http://localhost:3000
```

## 4. Database Schema Update

Make sure your database has the `googleId` field in the users table. The setup script in `server.js` should handle this automatically.

## 5. Test the Implementation

1. Start the backend server:
   ```bash
   cd backend
   npm start
   ```

2. Start the frontend:
   ```bash
   cd frontend
   npm start
   ```

3. Navigate to `http://localhost:3000/login`
4. Click "Continue with Google"
5. Complete the Google Sign-In flow
6. You should be redirected back to the app and logged in

## 6. Production Deployment

For production deployment:

1. Update your Google Cloud Console with production URLs:
   - Authorized JavaScript origins: `https://your-production-frontend.com`
   - Authorized redirect URIs: `https://your-production-backend.com/api/auth/google/callback`

2. Update your production environment variables:
   ```bash
   GOOGLE_CLIENT_ID=your-production-client-id
   GOOGLE_CLIENT_SECRET=your-production-client-secret
   GOOGLE_CALLBACK_URL=https://your-production-backend.com/api/auth/google/callback
   FRONTEND_URL=https://your-production-frontend.com
   ```

## 7. Security Notes

- Never commit your `.env` file to version control
- Use strong secrets for JWT_SECRET and SESSION_SECRET
- Regularly rotate your OAuth secrets
- Enable Google's security features like 2FA on your Google Cloud account

## 8. Troubleshooting

**Common Issues:**
- **Redirect URI mismatch**: Make sure the redirect URI in Google Console matches exactly
- **CORS issues**: Ensure your frontend URL is in the authorized JavaScript origins
- **Token not stored**: Check browser console for errors and ensure localStorage is accessible
- **User not created**: Check backend logs for database connection issues

**Debug Steps:**
1. Check browser network tab for OAuth flow requests
2. Check backend console for authentication logs
3. Verify environment variables are loaded correctly
4. Test with a fresh Google account if needed
