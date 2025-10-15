#!/bin/bash

echo "========================================"
echo "Testing Gig Applications Functionality"
echo "========================================"
echo

# Test 1: Get applications for a gig (requires authentication)
echo "Test 1: Getting applications for a gig..."
echo "NOTE: This requires a valid JWT token and gig ID"
echo
echo "Example command:"
echo "curl -X GET http://localhost:5000/api/gigs/YOUR_GIG_ID/applications \\"
echo "  -H \"Authorization: Bearer YOUR_JWT_TOKEN\""
echo

# Test 2: Update application status (accept)
echo "Test 2: Accepting an application..."
echo
echo "Example command:"
echo "curl -X PUT http://localhost:5000/api/gigs/applications/YOUR_APPLICATION_ID/status \\"
echo "  -H \"Content-Type: application/json\" \\"
echo "  -H \"Authorization: Bearer YOUR_JWT_TOKEN\" \\"
echo "  -d '{\"status\":\"accepted\"}'"
echo

# Test 3: Update application status (reject)
echo "Test 3: Rejecting an application..."
echo
echo "Example command:"
echo "curl -X PUT http://localhost:5000/api/gigs/applications/YOUR_APPLICATION_ID/status \\"
echo "  -H \"Content-Type: application/json\" \\"
echo "  -H \"Authorization: Bearer YOUR_JWT_TOKEN\" \\"
echo "  -d '{\"status\":\"rejected\"}'"
echo

# Test 4: Get user's applications
echo "Test 4: Getting user's applications..."
echo
echo "Example command:"
echo "curl -X GET http://localhost:5000/api/gigs/my-applications \\"
echo "  -H \"Authorization: Bearer YOUR_JWT_TOKEN\""
echo

echo "========================================"
echo "Tests Complete!"
echo "========================================"
echo
echo "NOTE: Replace YOUR_GIG_ID, YOUR_APPLICATION_ID, and YOUR_JWT_TOKEN with actual values"
echo
echo "To get a JWT token:"
echo "1. Register a new user or login"
echo "2. Check the response for the token"
echo
echo "To get a gig ID:"
echo "1. Create a gig or browse existing gigs"
echo "2. Use the gig ID from the response"
echo
echo "To get an application ID:"
echo "1. Apply to a gig"
echo "2. Use the application ID from the response"
echo
