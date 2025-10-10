const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

// Sample data arrays
const firstNames = [
  'Adebayo', 'Chioma', 'Emeka', 'Fatima', 'Ibrahim', 'Kemi', 'Oluwaseun', 'Ngozi',
  'Tunde', 'Amara', 'Chidi', 'Blessing', 'Yusuf', 'Aisha', 'Kunle', 'Zainab',
  'Adeola', 'Chiamaka', 'Babatunde', 'Hauwa', 'Segun', 'Nneka', 'Abdullahi', 'Folake',
  'Chukwuemeka', 'Mariam', 'Oluwatobi', 'Aminat', 'Femi', 'Halima', 'Biodun', 'Safiya',
  'James', 'Sarah', 'Michael', 'Grace', 'David', 'Faith', 'Daniel', 'Joy',
  'Emmanuel', 'Peace', 'Samuel', 'Mercy', 'Joseph', 'Hope', 'Benjamin', 'Love',
  'John', 'Mary', 'Peter', 'Elizabeth', 'Paul', 'Ruth', 'Matthew', 'Esther'
];

const lastNames = [
  'Adeyemi', 'Okafor', 'Bello', 'Nwosu', 'Musa', 'Eze', 'Suleiman', 'Okonkwo',
  'Yusuf', 'Okoro', 'Mohammed', 'Chukwu', 'Hassan', 'Ojo', 'Usman', 'Nwankwo',
  'Abubakar', 'Obi', 'Aliyu', 'Okeke', 'Garba', 'Ike', 'Lawal', 'Onyeka',
  'Williams', 'Johnson', 'Brown', 'Davis', 'Miller', 'Wilson', 'Moore', 'Taylor',
  'Anderson', 'Thomas', 'Jackson', 'White', 'Harris', 'Martin', 'Thompson', 'Garcia'
];

const skills = [
  'Web Development', 'Mobile Development', 'UI/UX Design', 'Graphic Design',
  'Content Writing', 'Copywriting', 'Digital Marketing', 'Social Media Marketing',
  'Video Editing', 'Animation', 'Photography', 'Music Production',
  'Data Analysis', 'Business Strategy', 'Project Management', 'SEO',
  'Brand Design', 'Illustration', 'Voice Over', 'Translation',
  'WordPress', 'Shopify', 'React Development', 'Python Programming'
];

const locations = [
  'Lagos, Nigeria', 'Abuja, Nigeria', 'Port Harcourt, Nigeria', 'Ibadan, Nigeria',
  'Kano, Nigeria', 'Benin City, Nigeria', 'Enugu, Nigeria', 'Kaduna, Nigeria',
  'Accra, Ghana', 'Nairobi, Kenya', 'Cape Town, South Africa', 'Johannesburg, South Africa',
  'London, UK', 'New York, USA', 'Toronto, Canada', 'Dubai, UAE',
  'Berlin, Germany', 'Paris, France', 'Amsterdam, Netherlands', 'Barcelona, Spain'
];

const bios = [
  'Passionate creator with years of experience delivering exceptional results.',
  'Transforming ideas into reality, one project at a time.',
  'Award-winning professional dedicated to excellence and innovation.',
  'Helping businesses grow through creative solutions.',
  'Specialist in creating impactful digital experiences.',
  'Bringing creativity and technical expertise to every project.',
  'Committed to delivering high-quality work on time.',
  'Creative problem solver with a keen eye for detail.',
  'Building brands and experiences that resonate.',
  'Experienced professional ready to bring your vision to life.'
];

const gigTitles = [
  'Professional Logo Design for Your Brand',
  'Modern Website Development with React',
  'Social Media Marketing Strategy',
  'SEO Optimization for Your Website',
  'Video Editing for YouTube Content',
  'Mobile App Development (iOS & Android)',
  'Content Writing for Blogs and Websites',
  'Brand Identity Design Package',
  'E-commerce Store Setup on Shopify',
  'Professional Photography Services',
  'Animated Explainer Video Creation',
  'Digital Marketing Campaign Management',
  'UI/UX Design for Mobile Apps',
  'WordPress Website Customization',
  'Voice Over for Commercials',
  'Data Analysis and Visualization',
  'Business Plan Development',
  'Instagram Growth and Management',
  'Product Photography and Editing',
  'Email Marketing Campaign Setup'
];

const gigDescriptions = [
  'I will create a stunning, professional design that perfectly represents your brand identity and values. With years of experience and hundreds of satisfied clients, I guarantee quality work delivered on time.',
  'Looking for a modern, responsive website? I specialize in creating fast, beautiful websites using the latest technologies. Your satisfaction is my priority.',
  'Transform your online presence with expert strategies tailored to your business. I will help you reach your target audience and achieve measurable results.',
  'Boost your website visibility and organic traffic with proven SEO techniques. I use white-hat methods to ensure long-term success for your business.',
  'Professional video editing services to make your content stand out. I handle everything from basic cuts to advanced effects and color grading.',
  'I will develop a high-quality mobile application for both iOS and Android platforms. Clean code, smooth performance, and user-friendly interface guaranteed.',
  'Engaging, SEO-optimized content that converts readers into customers. I write in a clear, compelling style that resonates with your audience.',
  'Complete brand identity package including logo, color palette, typography, and brand guidelines. Let me help you build a memorable brand.',
  'I will set up a fully functional e-commerce store on Shopify with payment integration, product listings, and a professional design.',
  'Capture your special moments with professional photography. I specialize in events, portraits, and product photography with quick turnaround.'
];

const categories = [
  'Web Development', 'Mobile Development', 'Graphic Design', 'Writing & Translation',
  'Digital Marketing', 'Video & Animation', 'Music & Audio', 'Business',
  'Data Science', 'Photography'
];

// Generate random user
const generateUser = (index) => {
  const firstName = firstNames[Math.floor(Math.random() * firstNames.length)];
  const lastName = lastNames[Math.floor(Math.random() * lastNames.length)];
  const fullName = `${firstName} ${lastName}`;
  const username = `${firstName.toLowerCase()}${lastName.toLowerCase()}${index}`;
  const email = `${username}@kre8.com`;
  const userType = Math.random() > 0.5 ? 'professional' : 'entrepreneur';
  
  const primarySkill = skills[Math.floor(Math.random() * skills.length)];
  let secondarySkill = skills[Math.floor(Math.random() * skills.length)];
  while (secondarySkill === primarySkill) {
    secondarySkill = skills[Math.floor(Math.random() * skills.length)];
  }
  
  const additionalSkillsArray = [];
  for (let i = 0; i < Math.floor(Math.random() * 4) + 1; i++) {
    const skill = skills[Math.floor(Math.random() * skills.length)];
    if (!additionalSkillsArray.includes(skill) && skill !== primarySkill && skill !== secondarySkill) {
      additionalSkillsArray.push(skill);
    }
  }
  
  return {
    fullName,
    username,
    email,
    phoneNumber: `+234${Math.floor(Math.random() * 9000000000 + 1000000000)}`,
    password: 'password123', // Will be hashed
    userType,
    primarySkill,
    secondarySkill,
    agreeToTerms: true,
    location: locations[Math.floor(Math.random() * locations.length)],
    bio: bios[Math.floor(Math.random() * bios.length)],
    hourlyRate: userType === 'professional' ? `${Math.floor(Math.random() * 150) + 20}` : null,
    additionalSkills: additionalSkillsArray.join(', '),
    instagram: Math.random() > 0.3 ? username : null,
    twitter: Math.random() > 0.4 ? username : null,
    portfolio: Math.random() > 0.5 ? `https://${username}.com` : null,
    availability: ['available', 'busy', 'unavailable'][Math.floor(Math.random() * 3)]
  };
};

// Generate random gig
const generateGig = (userId, index) => {
  const titleIndex = index % gigTitles.length;
  const descIndex = Math.floor(Math.random() * gigDescriptions.length);
  
  return {
    title: gigTitles[titleIndex],
    description: gigDescriptions[descIndex],
    category: categories[Math.floor(Math.random() * categories.length)],
    price: Math.floor(Math.random() * 950) + 50, // $50 - $1000
    deliveryTime: Math.floor(Math.random() * 28) + 1, // 1-28 days
    requirements: Math.random() > 0.5 
      ? 'Please provide detailed requirements and any reference materials. Clear communication is essential for project success.'
      : null,
    status: Math.random() > 0.2 ? 'active' : (Math.random() > 0.5 ? 'completed' : 'paused'),
    createdById: userId
  };
};

// Main seed function
async function seedDatabase() {
  console.log('🌱 Starting database seeding...\n');
  
  try {
    // Clear existing data
    console.log('🗑️  Clearing existing data...');
    await prisma.savedGig.deleteMany({});
    await prisma.gig.deleteMany({});
    await prisma.user.deleteMany({});
    console.log('✅ Existing data cleared\n');
    
    // Create 146 users
    console.log('👥 Creating 146 users...');
    const users = [];
    const hashedPassword = await bcrypt.hash('password123', 10);
    
    for (let i = 0; i < 146; i++) {
      const userData = generateUser(i);
      userData.password = hashedPassword; // Use pre-hashed password for speed
      
      const user = await prisma.user.create({
        data: userData
      });
      
      users.push(user);
      
      if ((i + 1) % 20 === 0) {
        console.log(`   Created ${i + 1}/146 users...`);
      }
    }
    console.log(`✅ Created ${users.length} users\n`);
    
    // Create 24 gigs from random users
    console.log('💼 Creating 24 gigs...');
    const gigs = [];
    
    for (let i = 0; i < 24; i++) {
      const randomUser = users[Math.floor(Math.random() * users.length)];
      const gigData = generateGig(randomUser.id, i);
      
      const gig = await prisma.gig.create({
        data: gigData
      });
      
      gigs.push(gig);
      console.log(`   Created gig ${i + 1}/24: "${gig.title}"`);
    }
    console.log(`✅ Created ${gigs.length} gigs\n`);
    
    // Create some saved gigs (random users saving random gigs)
    console.log('🔖 Creating saved gigs...');
    const savedGigsCount = Math.floor(Math.random() * 30) + 20; // 20-50 saved gigs
    
    for (let i = 0; i < savedGigsCount; i++) {
      try {
        const randomUser = users[Math.floor(Math.random() * users.length)];
        const randomGig = gigs[Math.floor(Math.random() * gigs.length)];
        
        await prisma.savedGig.create({
          data: {
            userId: randomUser.id,
            gigId: randomGig.id
          }
        });
      } catch (error) {
        // Skip if duplicate (user already saved this gig)
      }
    }
    console.log(`✅ Created saved gigs\n`);
    
    // Summary
    console.log('📊 Database Seeding Complete!\n');
    console.log('═══════════════════════════════════════');
    console.log(`👥 Total Users: ${users.length}`);
    console.log(`   - Professionals: ${users.filter(u => u.userType === 'professional').length}`);
    console.log(`   - Entrepreneurs: ${users.filter(u => u.userType === 'entrepreneur').length}`);
    console.log(`💼 Total Gigs: ${gigs.length}`);
    console.log(`   - Active: ${gigs.filter(g => g.status === 'active').length}`);
    console.log(`   - Completed: ${gigs.filter(g => g.status === 'completed').length}`);
    console.log(`   - Paused: ${gigs.filter(g => g.status === 'paused').length}`);
    console.log('═══════════════════════════════════════\n');
    
    console.log('🎉 You can now:');
    console.log('   1. Start the backend: npm run dev');
    console.log('   2. Start the frontend: npm start');
    console.log('   3. Login with any email: [username]@kre8.com');
    console.log('   4. Password for all accounts: password123\n');
    
    console.log('📝 Example accounts:');
    for (let i = 0; i < 5; i++) {
      console.log(`   - ${users[i].email} (${users[i].userType})`);
    }
    console.log('   - ... and 141 more!\n');
    
  } catch (error) {
    console.error('❌ Error seeding database:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// Run the seed function
seedDatabase()
  .then(() => {
    console.log('✅ Seeding completed successfully!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Seeding failed:', error);
    process.exit(1);
  });
