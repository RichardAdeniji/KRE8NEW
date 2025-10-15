@echo off
echo ========================================
echo Testing Message and Profile Buttons
echo ========================================
echo.

echo This test verifies that the Message and View Profile buttons
echo in the Applications Dashboard are now functional.
echo.

echo ========================================
echo Test Steps:
echo ========================================
echo.

echo 1. Login as an entrepreneur user
echo 2. Post a gig
echo 3. Have another user apply to the gig
echo 4. Go to Profile ^> Applications Received tab
echo 5. Select the gig with applications
echo 6. Test the Message button:
echo    - Should create a conversation with the applicant
echo    - Should navigate to Profile ^> Messages tab
echo    - Should show success toast
echo 7. Test the View Profile button:
echo    - Should navigate to the applicant's profile page
echo.

echo ========================================
echo Expected Behavior:
echo ========================================
echo.

echo Message Button:
echo - Creates a new conversation between you and the applicant
echo - Links the conversation to the specific gig (if available)
echo - Navigates to /profile?tab=messages
echo - Shows "Conversation started with [Applicant Name]" toast
echo.

echo View Profile Button:
echo - Navigates to /profile/[applicant-username]
echo - Shows the applicant's public profile
echo - Allows viewing their skills, bio, and other gigs
echo.

echo ========================================
echo API Endpoints Used:
echo ========================================
echo.

echo Message Button:
echo POST http://localhost:5000/api/messages/conversations
echo Body: {"participantIds":["applicant_id"],"gigId":"gig_id"}
echo.

echo View Profile Button:
echo GET http://localhost:5000/api/users/[username]
echo.

echo ========================================
echo Manual Testing Instructions:
echo ========================================
echo.

echo 1. Start the backend server:
echo    cd backend
echo    npm start
echo.

echo 2. Start the frontend:
echo    cd .. (or open new terminal)
echo    npm start
echo.

echo 3. Create test accounts:
echo    - Register as entrepreneur
echo    - Register as creator
echo.

echo 4. Test the flow:
echo    - Entrepreneur posts a gig
echo    - Creator applies to the gig
echo    - Entrepreneur goes to Applications Dashboard
echo    - Test both buttons
echo.

echo ========================================
echo Troubleshooting:
echo ========================================
echo.

echo If Message button fails:
echo - Check if user is authenticated
echo - Verify applicant ID is valid
echo - Check backend logs for conversation creation errors
echo.

echo If View Profile button fails:
echo - Check if applicant has a username
echo - Verify the profile route is working
echo - Check if the user exists in the database
echo.

echo ========================================
echo Test Complete!
echo ========================================
echo.
pause
