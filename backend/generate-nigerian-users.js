const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

// Nigerian names, locations, and skills for realistic profiles
const nigerianData = {
  firstNames: ['Chukwuemeka', 'Adebayo', 'Oluwaseun', 'Funmilayo', 'Babajide', 'Olufemi', 'Adewunmi', 'Tunde', 'Segun', 'Gbolahan', 'Obi', 'Emeka', 'Ifeanyichukwu', 'Nnamdi', 'Chinedu', 'Kelechi', 'Uche', 'Jide', 'Kunle', 'Tayo', 'Femi', 'Wale', 'Bayo', 'Sola', 'Tola', 'Remi', 'Bisi', 'Ronke', 'Funke'],
  lastNames: ['Okonkwo', 'Okafor', 'Eze', 'Nwankwo', 'Okeke', 'Adewale', 'Ogundipe', 'Balogun', 'Ogunleye', 'Osagie', 'Ezeji', 'Nwogu', 'Okafor', 'Ojikutelu', 'Akindele', 'Adegboye', 'Bamgbose', 'Oladimeji', 'Olatunji', 'Onyenekenwe', 'Ekwueme', 'Ogbuefi', 'Ojukwu', 'Akanmu', 'Okoro', 'Ezeh', 'Nwafor', 'Nwosike', 'Nwogwugwu', 'Okechukwu', 'Ihejirika', 'Nwabueze', 'Oduche', 'Onwuegbuzie', 'Ezeudu', 'Nwogwugwu', 'Okezie', 'Okonkwo', 'Okafor', 'Oladipo', 'Ezeonye', 'Nwankwo', 'Okeke', 'Adewale', 'Ogundipe', 'Balogun', 'Ogunleye', 'Osagie', 'Ezeji', 'Nwogu', 'Okafor', 'Ojikutelu', 'Akindele', 'Adegboye', 'Bamgbose', 'Oladimeji', 'Olatunji', 'Onyenekenwe', 'Ekwueme', 'Ogbuefi', 'Ojukwu', 'Akanmu', 'Okoro', 'Ezeh', 'Nwafor', 'Nwosike', 'Nwogwugwu', 'Okechukwu', 'Ihejirika', 'Nwabueze', 'Oduche', 'Onwuegbuzie', 'Ezeudu', 'Nwogwugwu', 'Okezie', 'Okonkwo', 'Okafor', 'Oladipo'],
  cities: ['Lagos', 'Abuja', 'Port Harcourt', 'Kano', 'Ibadan', 'Benin City', 'Ilorin', 'Oyo', 'Enugu', 'Abeokuta', 'Jos', 'Zaria', 'Maiduguri', 'Warri', 'Uyo', 'Calabar', 'Owerri', 'Aba', 'Onitsha', 'Oshogbo', 'Ife', 'Akure', 'Ikeja', 'Ijebu-Ode', 'Ota', 'Sango-Otta', 'Ikorodu', 'Epe', 'Iseyin', 'Eti-Osa', 'Mushin', 'Agege', 'Ketu', 'Badagry', 'Ijede', 'Ojo', 'Alimosho', 'Shomolu', 'Ipaja', 'Lekki'],
  skills: ['Web Development', 'Mobile App Development', 'UI/UX Design', 'Graphic Design', 'Content Writing', 'Digital Marketing', 'Social Media Management', 'Video Editing', 'Photography', 'Copywriting', 'SEO Optimization', 'Data Analysis', 'Project Management', 'Business Consulting', 'Sales', 'Customer Service', 'Accounting', 'Teaching', 'Translation', 'Voice Acting', 'Music Production', 'Fashion Design', 'Event Planning'],
  userTypes: ['freelancer', 'professional', 'business', 'creative', 'technical', 'entrepreneur'],
  bioTemplates: [
    'Passionate {skill} with {years} years of experience helping businesses achieve their digital goals.',
    'Creative {skill} specializing in {specialty}. Love bringing ideas to life through innovative design.',
    'Results-driven {skill} with proven track record of delivering high-quality {deliverable}.',
    'Tech-savvy {skill} with expertise in {technologies}. Always learning and adapting to new technologies.',
    'Detail-oriented {skill} with keen eye for {quality}. Committed to excellence in every project.',
    'Strategic thinker with ability to {action} effectively and deliver {outcome}.',
    'Customer-focused {skill} dedicated to providing {service} solutions that exceed expectations.',
    'Innovative {skill} with passion for {innovation} and creative problem-solving.',
    'Reliable {skill} with strong work ethic and commitment to {value}.'
  ]
};

// Generate realistic Nigerian user profiles
async function generateNigerianUsers(count = 700) {
  const prisma = new PrismaClient();
  const users = [];
  
  try {
    await prisma.$connect();
    console.log(`🇳🇬 Generating ${count} Nigerian user profiles...`);
    
    for (let i = 0; i < count; i++) {
      const firstName = nigerianData.firstNames[Math.floor(Math.random() * nigerianData.firstNames.length)];
      const lastName = nigerianData.lastNames[Math.floor(Math.random() * nigerianData.lastNames.length)];
      const city = nigerianData.cities[Math.floor(Math.random() * nigerianData.cities.length)];
      const primarySkill = nigerianData.skills[Math.floor(Math.random() * nigerianData.skills.length)];
      const secondarySkill = nigerianData.skills[Math.floor(Math.random() * nigerianData.skills.length)];
      const userType = nigerianData.userTypes[Math.floor(Math.random() * nigerianData.userTypes.length)];
      
      const fullName = `${firstName} ${lastName}`;
      const username = `${firstName.toLowerCase()}${lastName.toLowerCase()}${Math.floor(Math.random() * 1000)}`;
      const email = `${firstName.toLowerCase()}.${lastName.toLowerCase()}@${generateNigerianEmailDomain()}`;
      
      // Generate bio
      const bioTemplate = nigerianData.bioTemplates[Math.floor(Math.random() * nigerianData.bioTemplates.length)];
      const years = Math.floor(Math.random() * 10) + 1;
      const bio = bioTemplate
        .replace('{skill}', primarySkill)
        .replace('{years}', years.toString())
        .replace('{specialty}', secondarySkill)
        .replace('{deliverable}', 'solutions')
        .replace('{technologies}', 'modern technologies')
        .replace('{quality}', 'quality and precision')
        .replace('{action}', 'communicate and collaborate')
        .replace('{outcome}', 'exceptional results')
        .replace('{service}', 'value-added')
        .replace('{innovation}', 'creative solutions')
        .replace('{value}', 'client satisfaction');
      
      // Generate portfolio links
      const portfolioLinks = [
        {
          platform: 'Behance',
          url: `https://behance.net/${username}`
        },
        {
          platform: 'GitHub',
          url: `https://github.com/${username}`
        },
        {
          platform: 'LinkedIn',
          url: `https://linkedin.com/in/${username}`
        }
      ];
      
      // Generate social media
      const instagram = `${username}`;
      const twitter = `@${username}`;
      
      // Generate professional details
      const hourlyRate = `₦${Math.floor(Math.random() * 50) + 10}k-${Math.floor(Math.random() * 50) + 60}k`;
      const availability = Math.random() > 0.3 ? 'available' : 'busy';
      
      const hashedPassword = await bcrypt.hash('password123', 10);
      
      const userData = {
        fullName,
        username,
        email,
        password: hashedPassword,
        phoneNumber: `+234${Math.floor(Math.random() * 900000000) + 100000000}`,
        userType,
        primarySkill,
        secondarySkill,
        agreeToTerms: true,
        profileComplete: true,
        location: `${city}, Nigeria`,
        bio,
        hourlyRate,
        additionalSkills: `${secondarySkill}, ${nigerianData.skills[Math.floor(Math.random() * nigerianData.skills.length)]}`,
        instagram,
        twitter,
        portfolio: `https://${username}.portfolio.com`,
        portfolioLinks,
        availability,
        role: 'user',
        status: 'active'
      };
      
      users.push(userData);
      
      // Create user in database
      try {
        await prisma.user.create({ data: userData });
        if ((i + 1) % 50 === 0 || i === count - 1) {
          console.log(`✅ Created ${i + 1}/${count} users: ${fullName} from ${city}`);
        }
      } catch (userError) {
        console.error(`❌ Failed to create user ${fullName}:`, userError.message);
      }
    }
    
    console.log(`\n🎉 Successfully generated ${users.length} Nigerian user profiles!`);
    console.log(`📍 Cities covered: ${[...new Set(nigerianData.cities.filter(city => users.some(user => user.location.includes(city))))].join(', ')}`);
    console.log(`💼 Skills covered: ${[...new Set(nigerianData.skills.filter(skill => users.some(user => user.primarySkill === skill || user.secondarySkill === skill)))].join(', ')}`);
    console.log(`📊 Total users: ${users.length}`);
    console.log(`📈 Average hourly rate: ₦${Math.floor(users.reduce((sum, user) => sum + parseInt(user.hourlyRate.replace('₦', '').replace('k', '000')), 0) / users.length)}k`);
    
  } catch (error) {
    console.error('❌ Error generating users:', error);
  } finally {
    await prisma.$disconnect();
  }
  
  return users;
}

// Generate Nigerian email domains
function generateNigerianEmailDomain() {
  const domains = ['gmail.com', 'yahoo.com', 'outlook.com', 'hotmail.com', 'naija.com', 'ngmail.com', 'kreativelife.com', 'techhub.ng', 'digitalnigeria.com'];
  return domains[Math.floor(Math.random() * domains.length)];
}

// Main execution
if (require.main === module) {
  const count = parseInt(process.argv[2]) || 700;
  console.log(`🇳🇬 Starting Nigerian User Profile Generator`);
  console.log(`📊 Target: ${count} users`);
  
  generateNigerianUsers(count)
    .then(() => {
      console.log('\n✅ User generation completed!');
      console.log('🚀 Your KRE8 platform now has realistic Nigerian user profiles!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ User generation failed:', error);
      process.exit(1);
    });
}

module.exports = { generateNigerianUsers, nigerianData };
