// Quick test script to check if update endpoint works
// Run with: node test-update.js

const token = 'YOUR_TOKEN_HERE'; // Replace with your actual token from localStorage

fetch('http://localhost:5000/api/users/profile', {
  method: 'PUT',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  },
  body: JSON.stringify({
    location: 'Lagos, Nigeria',
    bio: 'Test bio',
    hourlyRate: '50'
  })
})
.then(res => res.json())
.then(data => {
  console.log('✅ Success:', data);
})
.catch(err => {
  console.error('❌ Error:', err);
});

console.log('Testing update endpoint...');
console.log('Make sure:');
console.log('1. Backend is running on port 5000');
console.log('2. You have a valid token');
console.log('3. Database migration has been run');
