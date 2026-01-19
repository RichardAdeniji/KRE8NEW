# KRE8 Platform - Signup Flow & Fields Collection Guide

## 📋 Complete Signup Flow Overview

The KRE8 signup process is a **3-step wizard** that collects different information based on account type.

---

## 🎯 Flow Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                    STEP 0: Choose Account Type               │
│  User selects: Company OR Professional                       │
│  ↓                                                            │
│                    STEP 1: Account Information               │
│  Basic account details (same for both types)                 │
│  ↓                                                            │
│                    STEP 2: Profile Setup                     │
│  Personalized fields based on account type                   │
│  ↓                                                            │
│                    SUBMIT & REGISTER                         │
│  Backend creates user + optional Company record              │
│  ↓                                                            │
│                    REDIRECT                                  │
│  → /profile (to complete additional details)                 │
└─────────────────────────────────────────────────────────────┘
```

---

## 📝 STEP 0: Choose Account Type

**Purpose:** Determine user type to personalize the rest of the flow

### Fields Collected:
- **userType** (required)
  - Options: `"company"` OR `"professional"`
  - Selection required to proceed

### UI Elements:
- **Company Option:**
  - Icon: 🏢
  - Title: "Company"
  - Description: "Hire talented professionals for your projects"

- **Professional Option:**
  - Icon: 🎨
  - Title: "Professional"
  - Description: "Offer your creative services and skills"

### Validation:
- User must select one option
- Error message: "Please select whether you are a Company or Professional"

### Next Action:
- Click "Continue" → Moves to Step 1

---

## 📝 STEP 1: Account Information

**Purpose:** Collect basic authentication and contact information

### Fields Collected (Same for Both Types):

| Field | Type | Required | Validation | Description |
|-------|------|----------|------------|-------------|
| **fullName** | text | ✅ Yes | Non-empty string | Company/Contact Name (Companies) or Full Name (Professionals) |
| **username** | text | ✅ Yes | 3+ chars, alphanumeric + underscore only | Unique username (real-time checked) |
| **email** | email | ✅ Yes | Valid email format | Unique email address (real-time checked) |
| **phoneNumber** | tel | ✅ Yes | Valid phone format | Contact phone number |
| **password** | password | ✅ Yes | Min 8 characters | Account password |
| **confirmPassword** | password | ✅ Yes | Must match password | Password confirmation |

### Personalized Labels:
- **fullName label:**
  - Companies: "Company/Contact Name"
  - Professionals: "Full Name"

- **fullName placeholder:**
  - Companies: "Enter company or contact name"
  - Professionals: "Enter your full name"

### Real-Time Validation:
- ✅ **Email:** Checks availability via API after 500ms delay
- ✅ **Username:** Checks availability via API after 500ms delay

### Validation Rules:

**fullName:**
- Cannot be empty
- Must be trimmed (whitespace removed)

**username:**
- Minimum 3 characters
- Only letters, numbers, and underscores allowed
- Must be unique (checked in real-time)
- Pattern: `/^[a-zA-Z0-9_]+$/`

**email:**
- Must be valid email format
- Pattern: `/^\S+@\S+\.\S+$/`
- Must be unique (checked in real-time)

**phoneNumber:**
- Must be valid phone format
- Pattern: `/^\+?[\d\s\-()]+$/`
- Can include: digits, spaces, hyphens, parentheses, optional `+` prefix

**password:**
- Minimum 8 characters
- No maximum length specified

**confirmPassword:**
- Must exactly match `password` field

### Next Action:
- Click "Next" → Moves to Step 2 (if validation passes)

---

## 📝 STEP 2: Profile Setup

**Purpose:** Collect profile-specific information based on account type

### Fields Collected:

| Field | Type | Required | Validation | Description |
|-------|------|----------|------------|-------------|
| **primarySkill** | text | ✅ Yes | Non-empty, different from secondary | Primary service area (Companies) or Primary skill (Professionals) |
| **secondarySkill** | text | ✅ Yes | Non-empty, different from primary | Secondary service area (Companies) or Secondary skill (Professionals) |
| **agreeToTerms** | checkbox | ✅ Yes | Must be checked | Agreement to Terms of Service and Privacy Policy |

### Personalized Labels & Placeholders:

#### For Companies:

**primarySkill:**
- Label: "Primary Service Area"
- Placeholder: "What services do you typically need? (e.g., Web Development, Graphic Design)"
- Error: "Primary service area is required"

**secondarySkill:**
- Label: "Secondary Service Area"
- Placeholder: "What other services do you need? (e.g., Content Writing, Video Editing)"
- Error: "Secondary service area is required" or "Secondary service area must be different from primary"

#### For Professionals:

**primarySkill:**
- Label: "Primary Skill"
- Placeholder: "Enter your primary skill (e.g., Graphic Design, Web Development)"
- Error: "Primary skill is required"

**secondarySkill:**
- Label: "Secondary Skill"
- Placeholder: "Enter your secondary skill (e.g., Content Writing, Video Editing)"
- Error: "Secondary skill is required" or "Secondary skill must be different from primary skill"

### Validation Rules:

**primarySkill:**
- Cannot be empty
- Must be different from `secondarySkill`

**secondarySkill:**
- Cannot be empty
- Must be different from `primarySkill`

**agreeToTerms:**
- Must be checked (boolean: `true`)
- Error: "You must agree to the terms and conditions"

### Next Action:
- Click "Create Account" → Submits form and registers user

---

## 🔄 Backend Processing (After Form Submission)

### API Endpoint:
```
POST /api/auth/register
```

### Request Payload:
```json
{
  "fullName": "John Doe",
  "username": "johndoe",
  "email": "john@example.com",
  "phoneNumber": "+1234567890",
  "password": "password123",
  "userType": "professional", // or "company"
  "primarySkill": "Web Development",
  "secondarySkill": "UI/UX Design",
  "agreeToTerms": true
}
```

### Backend Steps:

1. **Validation Checks:**
   - ✅ Email uniqueness check
   - ✅ Username uniqueness check
   - ✅ Password hashing (bcrypt, 10 rounds)

2. **User Creation:**
   ```javascript
   User.create({
     fullName,
     username,
     email,
     phoneNumber,
     password: hashedPassword,
     userType,
     primarySkill,
     secondarySkill,
     agreeToTerms
   })
   ```

3. **Company Record Creation (if userType === 'company'):**
   ```javascript
   Company.create({
     companyName: fullName,
     userId: user.id
   })
   ```
   - ⚠️ Note: Only basic Company record is created
   - Additional company details can be added later in profile

4. **JWT Token Generation:**
   - Token payload: `{ userId, email }`
   - Expiration: 7 days
   - Token returned in response

5. **Response:**
   ```json
   {
     "success": true,
     "message": "User registered successfully",
     "token": "jwt_token_here",
     "user": {
       "id": "uuid",
       "fullName": "John Doe",
       "username": "johndoe",
       "email": "john@example.com",
       // ... (password excluded)
     }
   }
   ```

---

## 🎯 Post-Registration Flow

### Immediate Actions:

1. **Token Storage:**
   - JWT token saved to `localStorage` as `kre8_token`
   - User context updated with user data

2. **Redirect:**
   - Navigate to `/profile` page
   - Allows user to complete additional profile details

### Profile Completion (Optional Additional Fields):

Users can later add (via `/profile` page):
- **Location** (city, country)
- **Bio** (description)
- **Hourly Rate** (for professionals)
- **Availability** status
- **Additional Skills** (beyond primary/secondary)
- **Social Links:**
  - Instagram
  - Twitter
  - Portfolio website
  - Portfolio Links (array of links)
- **Company Details** (for companies):
  - Industry
  - Company size
  - Website
  - Company description
  - Founded year
  - Registration number
  - Tax ID
  - Logo
  - LinkedIn/Twitter

---

## 📊 Complete Field Comparison

### Fields Collected During Signup:

| Field | Company | Professional | Notes |
|-------|---------|--------------|-------|
| **userType** | ✅ `"company"` | ✅ `"professional"` | Step 0 |
| **fullName** | ✅ (as Company/Contact Name) | ✅ (as Full Name) | Step 1 |
| **username** | ✅ | ✅ | Step 1 |
| **email** | ✅ | ✅ | Step 1 |
| **phoneNumber** | ✅ | ✅ | Step 1 |
| **password** | ✅ | ✅ | Step 1 |
| **confirmPassword** | ✅ | ✅ | Step 1 (frontend only) |
| **primarySkill** | ✅ (as Service Area) | ✅ (as Skill) | Step 2 |
| **secondarySkill** | ✅ (as Service Area) | ✅ (as Skill) | Step 2 |
| **agreeToTerms** | ✅ | ✅ | Step 2 |

### Fields Created Automatically:

| Field | Company | Professional | Notes |
|-------|---------|--------------|-------|
| **id** | ✅ (UUID) | ✅ (UUID) | Auto-generated |
| **role** | ✅ (`"user"`) | ✅ (`"user"`) | Default |
| **status** | ✅ (`"active"`) | ✅ (`"active"`) | Default |
| **profileComplete** | ✅ (`false`) | ✅ (`false`) | Default |
| **createdAt** | ✅ | ✅ | Timestamp |
| **updatedAt** | ✅ | ✅ | Timestamp |
| **Company record** | ✅ Created | ❌ Not created | Linked via userId |

---

## 🔐 Security & Validation

### Frontend Validation:
- ✅ Real-time email/username availability checking
- ✅ Client-side field validation before submission
- ✅ Password confirmation matching
- ✅ Form state management with error handling

### Backend Validation:
- ✅ Email uniqueness (database check)
- ✅ Username uniqueness (database check)
- ✅ Password hashing (bcrypt, 10 rounds)
- ✅ SQL injection protection (via Prisma ORM)
- ✅ XSS protection (input sanitization recommended)

### Error Handling:
- ✅ Duplicate email → "An account with this email already exists"
- ✅ Duplicate username → "This username is already taken"
- ✅ Validation errors → Field-specific error messages
- ✅ Network errors → Toast notification with retry option

---

## 🎨 UI/UX Features

### Dynamic Content:
- ✅ Left sidebar title changes based on userType
- ✅ Form labels adapt to account type
- ✅ Placeholder text personalized
- ✅ Error messages personalized

### User Experience:
- ✅ 3-step progress indicator
- ✅ "Back" button on steps 1 and 2
- ✅ Real-time validation feedback
- ✅ Loading states during API calls
- ✅ Success toast notification
- ✅ Automatic redirect after registration

### Alternative Signup:
- ✅ Google OAuth signup button available
- ✅ Redirects to `/api/auth/google` for OAuth flow
- ✅ Returns to `/auth/callback` with token

---

## 📋 Complete Field List (Database Schema)

### User Table Fields:

**Required at Signup:**
- `fullName` (String)
- `username` (String, unique)
- `email` (String, unique)
- `phoneNumber` (String)
- `password` (String, hashed)
- `userType` (String: "company" | "professional")
- `primarySkill` (String)
- `secondarySkill` (String)
- `agreeToTerms` (Boolean)

**Auto-generated:**
- `id` (UUID)
- `role` (String, default: "user")
- `status` (String, default: "active")
- `profileComplete` (Boolean, default: false)
- `createdAt` (DateTime)
- `updatedAt` (DateTime)

**Optional (Can be added later):**
- `location` (String?)
- `bio` (String?)
- `hourlyRate` (String?)
- `additionalSkills` (String?)
- `instagram` (String?)
- `twitter` (String?)
- `portfolio` (String?)
- `portfolioLinks` (Json?)
- `availability` (String?, default: "available")
- `googleId` (String?, for OAuth)

### Company Table Fields (if userType === 'company'):

**Created at Signup:**
- `companyName` (String, from fullName)
- `userId` (String, foreign key)

**Can be added later:**
- `industry` (String?)
- `companySize` (String?)
- `website` (String?)
- `description` (String?)
- `location` (String?)
- `foundedYear` (Int?)
- `registrationNumber` (String?)
- `taxId` (String?)
- `logo` (String?)
- `linkedin` (String?)
- `twitter` (String?)
- `isVerified` (Boolean, default: false)
- `verificationDocs` (String?)

---

## 🚀 Summary

### Signup Flow Summary:

1. **Step 0 (Choose Type):** Select Company or Professional
2. **Step 1 (Account Info):** Basic authentication & contact info
3. **Step 2 (Profile Setup):** Skills/service areas + terms agreement
4. **Submit:** Backend creates user + optional company record
5. **Redirect:** User sent to `/profile` to complete additional details

### Total Fields Collected:
- **Companies:** 9 fields (8 from form + 1 selection)
- **Professionals:** 9 fields (8 from form + 1 selection)

### Time to Complete:
- Estimated: 2-3 minutes
- Can be completed faster with Google OAuth (1-click)

---

**Last Updated:** December 2024  
**Version:** 1.0.0

