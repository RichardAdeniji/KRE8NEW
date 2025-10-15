@echo off
echo ========================================
echo Testing Personal Message Notifications
echo ========================================
echo.

echo This test verifies that users receive notifications when they
echo get new messages from other users.
echo.

echo ========================================
echo Features Implemented:
echo ========================================
echo.

echo 1. Message Notifications:
echo    - Created createNewMessageNotification function
echo    - Integrated into sendMessage function
echo    - Notifications sent to all other participants
echo    - Includes sender name and message preview
echo.

echo 2. Real-time Updates:
echo    - Added 30-second polling for notifications
echo    - Refresh notifications after sending messages
echo    - Automatic notification fetching on user login
echo.

echo 3. Notification Content:
echo    - Title: "New message from [Sender Name]"
echo    - Message: First 100 characters of message content
echo    - Action: Links to /profile?tab=messages
echo    - Metadata: Conversation ID, message ID, sender info
echo.

echo ========================================
echo Test Steps:
echo ========================================
echo.

echo 1. Start backend server:
echo    cd backend
echo    npm start
echo.

echo 2. Start frontend:
echo    cd .. (or new terminal)
echo    npm start
echo.

echo 3. Create two user accounts:
echo    - User A (sender)
echo    - User B (recipient)
echo.

echo 4. Test Message Notifications:
echo    a. Login as User A
echo    b. Go to User B's profile
echo    c. Click "Message" button to start conversation
echo    d. Send a message
echo    e. Login as User B
echo    f. Check notifications dropdown (bell icon)
echo    g. Should see "New message from User A" notification
echo    h. Click notification to go to Messages tab
echo.

echo 5. Test Real-time Updates:
echo    a. Keep User B logged in
echo    b. Login as User A in another browser/tab
echo    c. Send another message
echo    d. User B should see new notification within 30 seconds
echo    e. Notification count should update automatically
echo.

echo ========================================
echo Expected Behavior:
echo ========================================
echo.

echo Message Sending:
echo - Message is sent successfully
echo - Notification created for recipient
echo - Sender's notifications refresh
echo - Conversation list updates
echo.

echo Notification Display:
echo - Shows sender's name in title
echo - Shows message preview (first 100 chars)
echo - Links to Messages tab when clicked
echo - Appears in notification dropdown
echo - Updates unread count
echo.

echo Real-time Updates:
echo - Notifications poll every 30 seconds
echo - New notifications appear automatically
echo - Unread count updates in real-time
echo - No page refresh required
echo.

echo ========================================
echo API Endpoints Used:
echo ========================================
echo.

echo Send Message:
echo POST http://localhost:5000/api/messages/conversations/[id]/messages
echo Body: {"content":"message text","messageType":"text"}
echo.

echo Get Notifications:
echo GET http://localhost:5000/api/notifications
echo Headers: Authorization: Bearer [token]
echo.

echo ========================================
echo Files Modified:
echo ========================================
echo.

echo 1. backend/models/Notification.js
echo    - Added createNewMessageNotification function
echo    - Exported new function
echo.

echo 2. backend/models/Message.js
echo    - Updated sendMessage function
echo    - Added notification creation for recipients
echo    - Enhanced conversation data fetching
echo.

echo 3. src/context/NotificationContext.js
echo    - Added 30-second polling for notifications
echo    - Automatic refresh on user changes
echo.

echo 4. src/components/Messaging.js
echo    - Added useNotifications hook
echo    - Refresh notifications after sending messages
echo.

echo ========================================
echo Troubleshooting:
echo ========================================
echo.

echo If notifications don't appear:
echo - Check browser console for errors
echo - Verify backend is running
echo - Check if user is authenticated
echo - Verify notification polling is working
echo.

echo If notifications are delayed:
echo - Check polling interval (30 seconds)
echo - Verify network connectivity
echo - Check backend logs for errors
echo.

echo If notification content is wrong:
echo - Check message content length
echo - Verify sender name is correct
echo - Check notification metadata
echo.

echo ========================================
echo Test Complete!
echo ========================================
echo.
pause
