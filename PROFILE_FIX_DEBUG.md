# Profile Link Debugging

## Changes Made

### 1. Frontend Debug Logging (StaffFeedView.js)
- Added console.log for generated profile links
- Added console.warn when profile link cannot be generated
- Logs creator data when missing

### 2. Frontend Debug Logging (Profile.js)
- Added console.error when profile fetch fails
- Logs the identifier being fetched and response status

### 3. Frontend Debug Logging (ProfileHelpers.js)
- Added console.log for the API URL being called
- Added console.log for the response status and data

### 4. Backend Debug Logging (users.js)
- Added console.log for username lookup attempts
- Added console.log for UUID lookup attempts
- Added console.log for user status checks
- **Fixed UUID regex** - Changed from strict version-specific pattern to more permissive pattern:
  - Old: `/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i`
  - New: `/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i`

## What to Check

1. **Open browser console** and navigate to the home feed
2. **Click on a creator's profile** from a drop in the feed
3. **Check console logs** for:
   - "Profile link generated:" - should show the URL being navigated to
   - "Missing profile link for drop:" - if this appears, creator data is missing
   - "Fetching profile from:" - the API endpoint being called
   - "Profile fetch response:" - the API response status
   - "Profile fetch failed:" - if this appears, the API returned an error
   - Backend logs (if accessible):
     - "Username lookup for:"
     - "Username lookup failed, trying UUID lookup for:"
     - "UUID lookup result:"
     - "User found but status is not active:"

## Potential Issues

1. **Creator data missing username** - The drop's creator object might not have a username field
2. **Invalid UUID format** - The old regex was too strict for UUID versions
3. **User status not 'active'** - Backend returns 404 for non-active users
4. **Missing creator object** - If `drop.creator` is null/undefined in the feed

## Expected Flow

1. User clicks creator name/avatar in feed
2. StaffFeedView generates profile URL: `/profile/{username}` or `/profile/{id}`
3. Profile page loads and calls `fetchUserProfile(identifier)`
4. Backend receives request to `/api/users/{identifier}`
5. Backend tries username lookup first, then UUID fallback
6. Backend returns user data or 404
7. Frontend displays profile or error page

## Next Steps

After testing, remove the debug logging once the issue is identified and fixed.
