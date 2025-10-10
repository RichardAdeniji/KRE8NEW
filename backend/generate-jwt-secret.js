#!/usr/bin/env node

/**
 * JWT Secret Generator for KRE8 Platform
 * 
 * This script generates a cryptographically secure random string
 * suitable for use as a JWT_SECRET in production environments.
 * 
 * Usage:
 *   node generate-jwt-secret.js
 * 
 * The generated secret will be 128 characters long (64 bytes in hex).
 */

const crypto = require('crypto');

console.log('\n🔐 KRE8 JWT Secret Generator\n');
console.log('Generating cryptographically secure random secret...\n');

// Generate 64 random bytes and convert to hexadecimal string (128 characters)
const jwtSecret = crypto.randomBytes(64).toString('hex');

console.log('✅ Generated JWT Secret:\n');
console.log(jwtSecret);
console.log('\n📋 Copy the above secret and add it to your backend/.env file:');
console.log('   JWT_SECRET=' + jwtSecret);
console.log('\n⚠️  IMPORTANT SECURITY NOTES:');
console.log('   • Never commit this secret to version control');
console.log('   • Use different secrets for development and production');
console.log('   • Store production secrets in secure environment variables');
console.log('   • Rotate secrets periodically for enhanced security\n');
