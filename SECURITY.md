# 🔐 Security Guide for KRE8 Platform

## Critical Security Checklist

### ✅ Before Deployment

- [ ] Generate strong JWT_SECRET (128+ characters)
- [ ] Update all `.env` files with production secrets
- [ ] Verify `.env` files are in `.gitignore`
- [ ] Enable HTTPS in production
- [ ] Configure CORS for production domains only
- [ ] Review and update password policies
- [ ] Set up rate limiting on API endpoints
- [ ] Enable security headers (helmet.js)

---

## 🔑 JWT Secret Management

### Generate Strong Secret

**Run the generator:**
```bash
cd backend
node generate-jwt-secret.js
```

**Or use Node.js directly:**
```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

### Update Your Environment

**Development (`backend/.env`):**
```env
JWT_SECRET=your-dev-secret-here
```

**Production (Environment Variables):**
```env
JWT_SECRET=your-production-secret-here
```

⚠️ **NEVER use the same secret for development and production!**

---

## 🛡️ Security Best Practices

### Environment Variables

✅ **DO:**
- Store secrets in environment variables
- Use different secrets per environment
- Rotate secrets regularly (every 90 days)
- Use secret management services (AWS Secrets Manager, etc.)

❌ **DON'T:**
- Commit `.env` files to Git
- Share secrets via email or chat
- Use weak or predictable secrets
- Hardcode secrets in source code

### Password Security

Current implementation:
- ✅ Passwords hashed with bcryptjs (10 rounds)
- ✅ Never stored in plain text
- ✅ Validated on registration

**Recommended additions:**
```javascript
// Minimum password requirements
- At least 8 characters
- Contains uppercase and lowercase
- Contains numbers
- Contains special characters
```

### API Security

**Implemented:**
- ✅ JWT authentication
- ✅ Protected routes with middleware
- ✅ CORS enabled

**Recommended additions:**
- Rate limiting (express-rate-limit)
- Helmet.js for security headers
- Input validation (express-validator)
- SQL injection protection (Prisma handles this)

---

## 🚨 Common Security Issues

### Issue 1: Weak JWT Secret

**Problem:** Default or weak secrets can be cracked
**Solution:** Use cryptographically secure random strings (128+ chars)

### Issue 2: Exposed Environment Variables

**Problem:** `.env` files committed to Git
**Solution:** Verify `.gitignore` includes all `.env` files

### Issue 3: No Rate Limiting

**Problem:** API vulnerable to brute force attacks
**Solution:** Implement rate limiting

```javascript
// Example: Add to backend/server.js
const rateLimit = require('express-rate-limit');

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // limit each IP to 100 requests per windowMs
});

app.use('/api/', limiter);
```

### Issue 4: Missing Security Headers

**Problem:** No protection against common web vulnerabilities
**Solution:** Add helmet.js

```bash
npm install helmet
```

```javascript
// Add to backend/server.js
const helmet = require('helmet');
app.use(helmet());
```

---

## 🔒 Production Deployment Checklist

### Environment Configuration

```env
# Production .env
NODE_ENV=production
PORT=5000
DATABASE_URL=postgresql://...
JWT_SECRET=<128-char-random-string>
```

### Server Configuration

- [ ] HTTPS enabled (SSL/TLS certificate)
- [ ] CORS restricted to production domain
- [ ] Rate limiting enabled
- [ ] Security headers configured
- [ ] Error messages sanitized (no stack traces)
- [ ] Logging configured (Winston, Morgan)

### Database Security

- [ ] Strong database password
- [ ] Database not publicly accessible
- [ ] Regular backups configured
- [ ] Connection pooling enabled
- [ ] SSL/TLS for database connections

---

## 📋 Security Audit

Run this checklist before going live:

### Code Review
- [ ] No hardcoded secrets
- [ ] All user inputs validated
- [ ] SQL injection protection (Prisma)
- [ ] XSS protection
- [ ] CSRF protection for state-changing operations

### Dependencies
- [ ] Run `npm audit` and fix vulnerabilities
- [ ] Keep dependencies updated
- [ ] Remove unused dependencies

### Authentication
- [ ] JWT tokens expire (set expiration)
- [ ] Refresh token mechanism (optional)
- [ ] Logout invalidates tokens
- [ ] Password reset is secure

### API Endpoints
- [ ] All sensitive routes protected
- [ ] Input validation on all endpoints
- [ ] Error handling doesn't leak info
- [ ] Rate limiting on auth endpoints

---

## 🔄 Regular Maintenance

### Monthly
- Run `npm audit` and update packages
- Review access logs for suspicious activity
- Check for failed login attempts

### Quarterly
- Rotate JWT secrets
- Update SSL certificates (if self-managed)
- Review and update security policies

### Annually
- Full security audit
- Penetration testing
- Update dependencies to latest stable versions

---

## 📞 Security Incident Response

If you discover a security vulnerability:

1. **Don't panic** - Document the issue
2. **Assess impact** - What data is at risk?
3. **Patch immediately** - Fix the vulnerability
4. **Rotate secrets** - If secrets were exposed
5. **Notify users** - If user data was compromised
6. **Review logs** - Check for exploitation
7. **Update procedures** - Prevent future incidents

---

## 🛠️ Recommended Security Packages

```bash
# Install security packages
npm install helmet express-rate-limit express-validator cors
```

**helmet** - Security headers
**express-rate-limit** - Rate limiting
**express-validator** - Input validation
**cors** - CORS configuration

---

## 📚 Resources

- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [Node.js Security Best Practices](https://nodejs.org/en/docs/guides/security/)
- [JWT Best Practices](https://tools.ietf.org/html/rfc8725)
- [Express Security Guide](https://expressjs.com/en/advanced/best-practice-security.html)

---

**Security is an ongoing process, not a one-time task!**
