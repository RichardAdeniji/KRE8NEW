# KRE8 Backend Tests

This directory contains the test suite for the KRE8 backend API.

## Running Tests

### Prerequisites

- Node.js (v14 or higher)
- npm (v6 or higher)
- Prisma CLI (installed via `npm install -g prisma`)

### Running Tests

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Run the tests:
   ```bash
   npm test
   ```

   Or use the provided script from the project root:
   - On Windows: `test-gigs.bat`
   - On Unix-like systems: `./test-gigs.sh`

## Test Structure

- `gigs.test.js`: Tests for the gigs API endpoints
- `setup.js`: Test setup and teardown configuration
- `setup-db.js`: Database setup and cleanup utilities

## Test Database

Tests use a separate SQLite database file (`test.db`) to avoid affecting development data. This database is automatically reset before each test run.

## Writing Tests

When adding new tests:

1. Create a new test file following the naming convention `*.test.js`
2. Use the `supertest` library for HTTP requests
3. Follow the existing test patterns
4. Clean up any test data after each test

## Debugging Tests

To debug tests, you can use the `--runInBand` flag to run tests sequentially:

```bash
npm test -- --runInBand --watch
```

This will run tests in watch mode, re-running when files change.

## Coverage

To generate a test coverage report:

```bash
npm test -- --coverage
```

The coverage report will be available in the `coverage` directory.
