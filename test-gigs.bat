@echo off

REM Change to the backend directory
cd /d "%~dp0\backend"

REM Install dependencies if needed
echo Installing dependencies...
npm install

REM Run database migrations
echo Running database migrations...
npx prisma migrate reset --force

REM Run tests
echo Running tests...
npm test

REM Check test results
if %ERRORLEVEL% EQU 0 (
  echo ✅ All tests passed!
) else (
  echo ❌ Some tests failed.
  exit /b 1
)
