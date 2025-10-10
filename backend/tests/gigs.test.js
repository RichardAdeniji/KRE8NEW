const request = require('supertest');
const { app } = require('../server');
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

// Test user data
const testUser = {
  fullName: 'Test User',
  email: `test${Date.now()}@example.com`,
  password: 'password123',
  phoneNumber: '1234567890',
  userType: 'professional',
  primarySkill: 'Testing',
  secondarySkill: 'Development',
  agreeToTerms: true
};

describe('Gigs API', () => {
  let authToken;
  let userId;
  let testGigId;

  // Create a test user and get auth token before running tests
  beforeAll(async () => {
    // Create test user
    const userResponse = await request(app)
      .post('/api/auth/register')
      .send(testUser);
    
    userId = userResponse.body.user.id;
    
    // Login to get token
    const loginResponse = await request(app)
      .post('/api/auth/login')
      .send({
        email: testUser.email,
        password: testUser.password
      });
    
    authToken = loginResponse.body.token;
  });

  // Clean up test data after all tests
  afterAll(async () => {
    // Delete test gig if it exists
    if (testGigId) {
      await prisma.gig.deleteMany({
        where: { id: testGigId }
      });
    }
    
    // Delete test user
    await prisma.user.deleteMany({
      where: { email: testUser.email }
    });
    
    await prisma.$disconnect();
  });

  describe('POST /api/gigs', () => {
    it('should create a new gig', async () => {
      const gigData = {
        title: 'Test Gig',
        description: 'This is a test gig description.',
        category: 'Testing',
        price: 100,
        deliveryTime: 7,
        requirements: 'No special requirements'
      };

      const response = await request(app)
        .post('/api/gigs')
        .set('Authorization', `Bearer ${authToken}`)
        .send(gigData)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.gig).toHaveProperty('id');
      expect(response.body.gig.title).toBe(gigData.title);
      expect(response.body.gig.createdById).toBe(userId);
      
      // Save gig ID for other tests
      testGigId = response.body.gig.id;
    });

    it('should return 401 if not authenticated', async () => {
      const response = await request(app)
        .post('/api/gigs')
        .send({})
        .expect(401);

      expect(response.body.success).toBe(false);
    });
  });

  describe('GET /api/gigs', () => {
    it('should return a list of gigs', async () => {
      const response = await request(app)
        .get('/api/gigs')
        .expect(200);

      expect(Array.isArray(response.body.gigs)).toBe(true);
      expect(response.body).toHaveProperty('pagination');
    });
  });

  describe('GET /api/gigs/:id', () => {
    it('should return a single gig', async () => {
      const response = await request(app)
        .get(`/api/gigs/${testGigId}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.gig.id).toBe(testGigId);
    });

    it('should return 404 for non-existent gig', async () => {
      const response = await request(app)
        .get('/api/gigs/nonexistent')
        .expect(404);

      expect(response.body.success).toBe(false);
    });
  });

  describe('PUT /api/gigs/:id', () => {
    it('should update a gig', async () => {
      const updateData = {
        title: 'Updated Test Gig',
        price: 150
      };

      const response = await request(app)
        .put(`/api/gigs/${testGigId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send(updateData)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.gig.title).toBe(updateData.title);
      expect(response.body.gig.price).toBe(updateData.price);
    });

    it('should return 403 if not the gig owner', async () => {
      // Create another test user
      const otherUser = {
        ...testUser,
        email: `other${Date.now()}@example.com`
      };

      await request(app).post('/api/auth/register').send(otherUser);
      
      const loginResponse = await request(app)
        .post('/api/auth/login')
        .send({
          email: otherUser.email,
          password: otherUser.password
        });
      
      const otherToken = loginResponse.body.token;

      const response = await request(app)
        .put(`/api/gigs/${testGigId}`)
        .set('Authorization', `Bearer ${otherToken}`)
        .send({ title: 'Unauthorized Update' })
        .expect(403);

      expect(response.body.success).toBe(false);
    });
  });

  describe('DELETE /api/gigs/:id', () => {
    it('should delete a gig', async () => {
      const response = await request(app)
        .delete(`/api/gigs/${testGigId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      
      // Verify gig is deleted
      const gig = await prisma.gig.findUnique({
        where: { id: testGigId }
      });
      
      expect(gig).toBeNull();
    });
  });
});
