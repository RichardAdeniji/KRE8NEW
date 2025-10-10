@echo off
echo ========================================
echo Testing Gig Status Update Endpoint
echo ========================================
echo.

REM Test 1: Update gig status to paused
echo Test 1: Updating gig status to 'paused'...
curl -X PATCH http://localhost:5000/api/gigs/YOUR_GIG_ID/status ^
  -H "Content-Type: application/json" ^
  -H "Authorization: Bearer YOUR_JWT_TOKEN" ^
  -d "{\"status\":\"paused\"}"
echo.
echo.

REM Test 2: Update gig status to completed
echo Test 2: Updating gig status to 'completed'...
curl -X PATCH http://localhost:5000/api/gigs/YOUR_GIG_ID/status ^
  -H "Content-Type: application/json" ^
  -H "Authorization: Bearer YOUR_JWT_TOKEN" ^
  -d "{\"status\":\"completed\"}"
echo.
echo.

REM Test 3: Update gig status to active
echo Test 3: Updating gig status to 'active'...
curl -X PATCH http://localhost:5000/api/gigs/YOUR_GIG_ID/status ^
  -H "Content-Type: application/json" ^
  -H "Authorization: Bearer YOUR_JWT_TOKEN" ^
  -d "{\"status\":\"active\"}"
echo.
echo.

REM Test 4: Invalid status (should fail)
echo Test 4: Testing invalid status (should fail)...
curl -X PATCH http://localhost:5000/api/gigs/YOUR_GIG_ID/status ^
  -H "Content-Type: application/json" ^
  -H "Authorization: Bearer YOUR_JWT_TOKEN" ^
  -d "{\"status\":\"invalid\"}"
echo.
echo.

echo ========================================
echo Tests Complete!
echo ========================================
echo.
echo NOTE: Replace YOUR_GIG_ID and YOUR_JWT_TOKEN with actual values
echo.
pause
