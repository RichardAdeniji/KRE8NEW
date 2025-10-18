const fetch = require('node-fetch');

const API_BASE = process.env.API_BASE || 'http://localhost:5000/api';

async function testAuthEndpoints() {
  console.log('🧪 Testing Authentication Endpoints...\n');
  
  // Test 1: Health check
  console.log('1️⃣ Testing health endpoint...');
  try {
    const response = await fetch(`${API_BASE}/health`);
    const data = await response.json();
    console.log('✅ Health check:', data);
  } catch (error) {
    console.error('❌ Health check failed:', error.message);
  }
  
  // Test 2: Admin signup
  console.log('\n2️⃣ Testing admin signup...');
  try {
    const response = await fetch(`${API_BASE}/auth/admin/signup`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        fullName: 'Test Admin',
        email: 'testadmin@kre8.com',
        password: 'password123'
      })
    });
    
    const data = await response.json();
    console.log('📊 Admin signup response:', {
      status: response.status,
      success: data.success,
      message: data.message
    });
    
    if (response.ok) {
      console.log('✅ Admin signup successful');
    } else {
      console.log('❌ Admin signup failed:', data.message);
    }
  } catch (error) {
    console.error('❌ Admin signup error:', error.message);
  }
  
  // Test 3: Regular user signup
  console.log('\n3️⃣ Testing regular user signup...');
  try {
    const response = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        fullName: 'Test User',
        username: 'testuser123',
        email: 'testuser@kre8.com',
        password: 'password123',
        userType: 'professional',
        primarySkill: 'Web Development',
        secondarySkill: 'JavaScript',
        agreeToTerms: true
      })
    });
    
    const data = await response.json();
    console.log('📊 User signup response:', {
      status: response.status,
      success: data.success,
      message: data.message
    });
    
    if (response.ok) {
      console.log('✅ User signup successful');
    } else {
      console.log('❌ User signup failed:', data.message);
    }
  } catch (error) {
    console.error('❌ User signup error:', error.message);
  }
  
  // Test 4: Admin login
  console.log('\n4️⃣ Testing admin login...');
  try {
    const response = await fetch(`${API_BASE}/auth/admin/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        email: 'admin@kre8.com',
        password: 'password'
      })
    });
    
    const data = await response.json();
    console.log('📊 Admin login response:', {
      status: response.status,
      success: data.success,
      message: data.message
    });
    
    if (response.ok) {
      console.log('✅ Admin login successful');
    } else {
      console.log('❌ Admin login failed:', data.message);
    }
  } catch (error) {
    console.error('❌ Admin login error:', error.message);
  }
  
  console.log('\n🎯 Test completed!');
}

// Run if called directly
if (require.main === module) {
  testAuthEndpoints();
}

module.exports = { testAuthEndpoints };
