#!/bin/bash

# Change to the backend directory
cd "$(dirname "$0")/backend"

# Install dependencies if needed
echo "Installing dependencies..."
npm install

# Run database migrations
echo "Running database migrations..."
npx prisma migrate reset --force

# Run tests
echo "Running tests..."
npm test

# Check test results
if [ $? -eq 0 ]; then
  echo "✅ All tests passed!"
else
  echo "❌ Some tests failed."
  exit 1
fi
