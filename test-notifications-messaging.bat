@echo off
echo ========================================
echo Testing Notifications and Messaging
echo ========================================
echo.

REM Test 1: Get user notifications
echo Test 1: Getting user notifications...
echo.
echo Example command:
echo curl -X GET http://localhost:5000/api/notifications ^
echo   -H "Authorization: Bearer YOUR_JWT_TOKEN"
echo.

REM Test 2: Get unread notification count
echo Test 2: Getting unread notification count...
echo.
echo Example command:
echo curl -X GET http://localhost:5000/api/notifications/unread-count ^
echo   -H "Authorization: Bearer YOUR_JWT_TOKEN"
echo.

REM Test 3: Mark notification as read
echo Test 3: Marking notification as read...
echo.
echo Example command:
echo curl -X PUT http://localhost:5000/api/notifications/YOUR_NOTIFICATION_ID/read ^
echo   -H "Authorization: Bearer YOUR_JWT_TOKEN"
echo.

REM Test 4: Mark all notifications as read
echo Test 4: Marking all notifications as read...
echo.
echo Example command:
echo curl -X PUT http://localhost:5000/api/notifications/mark-all-read ^
echo   -H "Authorization: Bearer YOUR_JWT_TOKEN"
echo.

REM Test 5: Delete a notification
echo Test 5: Deleting a notification...
echo.
echo Example command:
echo curl -X DELETE http://localhost:5000/api/notifications/YOUR_NOTIFICATION_ID ^
echo   -H "Authorization: Bearer YOUR_JWT_TOKEN"
echo.

echo ========================================
echo Messaging Tests
echo ========================================
echo.

REM Test 6: Get user conversations
echo Test 6: Getting user conversations...
echo.
echo Example command:
echo curl -X GET http://localhost:5000/api/messages/conversations ^
echo   -H "Authorization: Bearer YOUR_JWT_TOKEN"
echo.

REM Test 7: Get conversation messages
echo Test 7: Getting conversation messages...
echo.
echo Example command:
echo curl -X GET http://localhost:5000/api/messages/conversations/YOUR_CONVERSATION_ID/messages ^
echo   -H "Authorization: Bearer YOUR_JWT_TOKEN"
echo.

REM Test 8: Send a message
echo Test 8: Sending a message...
echo.
echo Example command:
echo curl -X POST http://localhost:5000/api/messages/conversations/YOUR_CONVERSATION_ID/messages ^
echo   -H "Content-Type: application/json" ^
echo   -H "Authorization: Bearer YOUR_JWT_TOKEN" ^
echo   -d "{\"content\":\"Hello! How are you?\",\"messageType\":\"text\"}"
echo.

REM Test 9: Create a new conversation
echo Test 9: Creating a new conversation...
echo.
echo Example command:
echo curl -X POST http://localhost:5000/api/messages/conversations ^
echo   -H "Content-Type: application/json" ^
echo   -H "Authorization: Bearer YOUR_JWT_TOKEN" ^
echo   -d "{\"participantIds\":[\"USER_ID_1\",\"USER_ID_2\"],\"gigId\":\"GIG_ID\"}"
echo.

REM Test 10: Create gig conversation
echo Test 10: Creating a gig conversation...
echo.
echo Example command:
echo curl -X POST http://localhost:5000/api/messages/gig/YOUR_GIG_ID/conversation ^
echo   -H "Authorization: Bearer YOUR_JWT_TOKEN"
echo.

REM Test 11: Get unread message count
echo Test 11: Getting unread message count...
echo.
echo Example command:
echo curl -X GET http://localhost:5000/api/messages/unread-count ^
echo   -H "Authorization: Bearer YOUR_JWT_TOKEN"
echo.

echo ========================================
echo Tests Complete!
echo ========================================
echo.
echo NOTE: Replace YOUR_JWT_TOKEN, YOUR_NOTIFICATION_ID, YOUR_CONVERSATION_ID, etc. with actual values
echo.
echo To get a JWT token:
echo 1. Register a new user or login
echo 2. Check the response for the token
echo.
echo To get user IDs:
echo 1. Create multiple user accounts
echo 2. Use the user IDs from the registration response
echo.
echo To get a gig ID:
echo 1. Create a gig
echo 2. Use the gig ID from the response
echo.
echo To test notifications:
echo 1. Apply to a gig
echo 2. Accept/reject the application (this will create notifications)
echo 3. Check notifications endpoint
echo.
echo To test messaging:
echo 1. Create a conversation between two users
echo 2. Send messages back and forth
echo 3. Check conversations and messages endpoints
echo.
pause
