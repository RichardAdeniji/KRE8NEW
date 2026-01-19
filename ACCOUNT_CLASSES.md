# KRE8 Platform - Account Classes & User Types

## Overview

The KRE8 platform uses a **two-tier classification system** to organize users:

1. **User Type** (`userType`) - Defines the user's role in the marketplace
2. **System Role** (`role`) - Defines administrative permissions
3. **Account Status** (`status`) - Defines account state/availability

---

## 1. User Types (`userType`)

User types determine **what the user does** on the platform. Currently, there are **2 main user types**:

### 🎨 **Professional** (`professional`)
**Also called:** Creators, Freelancers, Service Providers

**Purpose:** Users who offer creative services and want to find work.

**Characteristics:**
- Can create and post gigs (job offerings)
- Can apply to gigs posted by others
- Have skills, portfolios, and hourly rates
- Primary role: **Service Provider**

**Typical Users:**
- Graphic designers
- Web developers
- Content creators
- Video editors
- Writers
- Photographers
- Other creative professionals

**Database Query:**
```javascript
userType: 'professional'
```

**Admin Stats Label:** `creators`

---

### 🏢 **Company** (`company`)
**Also called:** Entrepreneurs, Clients, Employers

**Purpose:** Users who need creative services and want to hire talent.

**Characteristics:**
- Can post gigs looking for professionals
- Can browse and hire professionals
- Have company profiles (if userType is 'company')
- Primary role: **Client/Employer**

**Special Feature:**
- When a user registers with `userType: 'company'`, a `Company` record is automatically created in the database with company details

**Database Query:**
```javascript
userType: 'company'
```

**Admin Stats Label:** `clients` or `companies`

**Company Model Fields:**
- `companyName`
- `industry`
- `companySize`
- `website`
- `description`
- `location`
- `foundedYear`
- `registrationNumber`
- `taxId`
- `logo`
- `linkedin`
- `twitter`
- `isVerified`
- `verificationDocs`

---

### 📝 **Note on Legacy: "Entrepreneur"**
**Status:** Deprecated / Being phased out

**Previous Value:** `entrepreneur`

**Current Status:**
- The codebase has been updated to use `company` instead of `entrepreneur`
- Some frontend code may still reference `entrepreneur` in places (see Profile.js line 515)
- Database schema allows any string value, so old `entrepreneur` records may still exist
- New registrations should use `company`

**Migration:**
```sql
UPDATE users SET userType = 'company' WHERE userType = 'entrepreneur';
```

---

## 2. System Roles (`role`)

System roles determine **administrative permissions** on the platform. Default: `"user"`.

### 👤 **User** (`user`)
**Default role for all new registrations**

**Permissions:**
- Full access to regular platform features
- Create and manage own gigs
- Apply to gigs
- Manage own profile
- Send messages
- No administrative privileges

**Database:**
```javascript
role: 'user'  // Default
```

---

### 👑 **Admin** (`admin`)
**Platform administrators with full control**

**Permissions:**
- ✅ All user permissions PLUS:
- ✅ Access to admin dashboard (`/api/admin/*`)
- ✅ View platform statistics
- ✅ Manage users (suspend, activate, delete)
- ✅ Manage gigs (flag, remove, moderate)
- ✅ Review and resolve reports
- ✅ View all conversations and messages
- ✅ Manage company verifications

**Restrictions:**
- Cannot delete their own admin account
- Account status can still be suspended by other admins

**How to Create:**
```bash
cd backend
node create-admin-user.js
```

**Default Admin Credentials:**
- Email: `admin@kre8.com`
- Username: `admin`
- Password: `admin123` (⚠️ Change immediately!)
- Role: `admin`

**Database:**
```javascript
role: 'admin'
```

---

### 🛡️ **Modulator** (`moderator`)
**Status:** Planned but not yet fully implemented

**Purpose:** Users with limited administrative powers for content moderation.

**Planned Permissions:**
- Moderate user-generated content
- Review reports
- Flag inappropriate content
- Limited user management

**Database:**
```javascript
role: 'moderator'
```

**Implementation Status:** Schema supports it, but routes/middleware not yet implemented.

---

## 3. Account Status (`status`)

Account status determines if an account is **active or restricted**. Default: `"active"`.

### ✅ **Active** (`active`)
**Default status for all new registrations**

**Meaning:** Account is fully functional and has access to all features.

**Can:**
- Log in
- Create gigs
- Apply to gigs
- Send messages
- Use all platform features

**Database:**
```javascript
status: 'active'  // Default
```

---

### ⏸️ **Suspended** (`suspended`)
**Account temporarily restricted by admin**

**Reason:** Stored in `suspensionReason` field

**Cannot:**
- Log in
- Access platform features
- Create new content

**Can Still:**
- View their existing profile (read-only)
- See suspension reason

**How to Suspend:**
```http
POST /api/admin/users/:userId/suspend
Body: { "reason": "Violation of terms of service" }
```

**How to Activate:**
```http
POST /api/admin/users/:userId/activate
```

**Database:**
```javascript
status: 'suspended'
suspensionReason: 'Reason for suspension'
```

---

### 🕐 **Pending** (`pending`)
**Account awaiting verification/approval**

**Used For:**
- New company accounts awaiting verification
- Accounts flagged for review
- Accounts with incomplete profiles

**Restrictions:**
- Limited access until approved
- May not be able to post gigs or apply

**Database:**
```javascript
status: 'pending'
```

---

### ❌ **Inactive** (`inactive`)
**Account deactivated by user or system**

**Meaning:** Account is disabled but not deleted.

**Cannot:**
- Log in
- Access platform

**Database:**
```javascript
status: 'inactive'
```

---

## Account Classification Summary

### Complete User Profile Example:

```javascript
{
  // Identity
  id: "uuid",
  fullName: "John Doe",
  username: "johndoe",
  email: "john@example.com",
  
  // User Type (What they do)
  userType: "professional",  // or "company"
  
  // System Role (Admin permissions)
  role: "user",  // or "admin", "moderator"
  
  // Account Status (Availability)
  status: "active",  // or "suspended", "pending", "inactive"
  suspensionReason: null,  // Only set if suspended
  
  // Profile
  primarySkill: "Web Design",
  secondarySkill: "UI/UX",
  location: "Lagos, Nigeria",
  bio: "Creative designer...",
  hourlyRate: "$50",
  
  // Additional
  profileComplete: true,
  agreeToTerms: true,
  createdAt: "2024-01-01T00:00:00Z"
}
```

---

## Admin Dashboard Statistics

The admin dashboard categorizes users as follows:

| Label | Database Query | Description |
|-------|----------------|-------------|
| **totalUsers** | `prisma.user.count()` | All registered users |
| **creators** | `userType: 'professional'` | Professional users (service providers) |
| **clients** | `userType: 'company'` | Company users (clients/employers) |
| **admins** | `role: 'admin'` | Admin users |
| **pendingVerifications** | `status: 'pending'` | Accounts awaiting approval |

**Code Reference:**
```javascript
// backend/routes/admin.js lines 45-60
const [
  totalUsers,
  creators,        // userType: 'professional'
  companies,       // userType: 'company'
  admins,          // role: 'admin'
  ...
] = await Promise.all([...]);
```

---

## Frontend User Type Selection

During registration, users can choose:

**SignUp Form Options:**
```javascript
// src/pages/SignUp.js
userType: 'company' | 'professional'
```

**UI Options:**
1. **Company** - For businesses looking to hire talent
2. **Professional** - For creatives offering services

---

## API Endpoints by Account Class

### User Type Filtering:
```http
GET /api/admin/users?role=professional  # Filter by userType
GET /api/admin/users?role=company       # Filter by userType
GET /api/admin/users?status=active      # Filter by status
GET /api/admin/users?status=suspended   # Filter by status
```

### Role-Based Access:
```http
GET /api/admin/*              # Requires role: 'admin'
GET /api/users/profile        # Requires role: 'user' or 'admin'
POST /api/gigs                # Requires role: 'user' or 'admin'
```

---

## Database Schema

### User Model Fields:

```prisma
model User {
  // User Type
  userType        String?  // 'professional' | 'company'
  
  // System Role
  role            String   @default("user")  // 'user' | 'admin' | 'moderator'
  
  // Account Status
  status          String   @default("active")  // 'active' | 'suspended' | 'pending' | 'inactive'
  suspensionReason String?
  
  // Relations
  company         Company?  // Only if userType is 'company'
}
```

---

## Best Practices

### ✅ DO:
- Use `userType` to determine marketplace behavior
- Use `role` to check administrative permissions
- Check `status` before allowing login or actions
- Create `Company` record when `userType === 'company'`

### ❌ DON'T:
- Don't use `role` to determine user type (use `userType` instead)
- Don't allow suspended users to perform actions
- Don't grant admin role without proper verification
- Don't hardcode user types - use constants/enums

---

## Migration Guide (Entrepreneur → Company)

If you have old `entrepreneur` userType records:

```sql
-- PostgreSQL
UPDATE users SET userType = 'company' WHERE userType = 'entrepreneur';

-- Or using Prisma
await prisma.user.updateMany({
  where: { userType: 'entrepreneur' },
  data: { userType: 'company' }
});
```

---

## Future Enhancements

**Planned Account Types:**
- **Agency** - Multiple users under one account
- **Influencer** - Special creator type with metrics
- **Enterprise** - Large company accounts with special features

**Planned Statuses:**
- **Banned** - Permanently restricted (different from suspended)
- **Verified** - Account identity verified (for companies)

---

**Last Updated:** December 2024  
**Version:** 1.0.0

