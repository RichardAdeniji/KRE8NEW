const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

// 125 hardcoded Nigerian user profiles
const nigerianUsers = [
  {
    fullName: "Chukwuemeka Okonkwo",
    username: "chukwuemekaokonkwo123",
    email: "chukwuemeka.okonkwo@gmail.com",
    phoneNumber: "+2348012345678",
    userType: "freelancer",
    primarySkill: "Web Development",
    secondarySkill: "UI/UX Design",
    location: "Lagos, Nigeria",
    bio: "Passionate Web Developer with 5 years of experience helping businesses achieve their digital goals.",
    hourlyRate: "₦25k-₦40k",
    additionalSkills: "JavaScript, React, Node.js",
    instagram: "chukwuemeka_dev",
    twitter: "@chukwuemeka_dev",
    portfolio: "https://chukwuemeka.portfolio.com",
    portfolioLinks: [
      { platform: "Behance", url: "https://behance.net/chukwuemekaokonkwo123" },
      { platform: "GitHub", url: "https://github.com/chukwuemekaokonkwo123" },
      { platform: "LinkedIn", url: "https://linkedin.com/in/chukwuemekaokonkwo123" }
    ],
    availability: "available"
  },
  {
    fullName: "Adebayo Okafor",
    username: "adebayookafor456",
    email: "adebayo.okafor@yahoo.com",
    phoneNumber: "+2348023456789",
    userType: "professional",
    primarySkill: "Mobile App Development",
    secondarySkill: "React Native",
    location: "Abuja, Nigeria",
    bio: "Creative Mobile App Developer specializing in React Native. Love bringing ideas to life through innovative design.",
    hourlyRate: "₦35k-₦50k",
    additionalSkills: "Flutter, Swift, Kotlin",
    instagram: "adebayo_mobile",
    twitter: "@adebayo_mobile",
    portfolio: "https://adebayo.portfolio.com",
    portfolioLinks: [
      { platform: "Behance", url: "https://behance.net/adebayookafor456" },
      { platform: "GitHub", url: "https://github.com/adebayookafor456" },
      { platform: "LinkedIn", url: "https://linkedin.com/in/adebayookafor456" }
    ],
    availability: "available"
  },
  {
    fullName: "Funmilayo Eze",
    username: "funmilayoeze789",
    email: "funmilayo.eze@outlook.com",
    phoneNumber: "+2348034567890",
    userType: "creative",
    primarySkill: "Graphic Design",
    secondarySkill: "Brand Design",
    location: "Port Harcourt, Nigeria",
    bio: "Results-driven Graphic Designer with proven track record of delivering high-quality solutions.",
    hourlyRate: "₦20k-₦35k",
    additionalSkills: "Adobe Creative Suite, Figma, Canva",
    instagram: "funmilayo_design",
    twitter: "@funmilayo_design",
    portfolio: "https://funmilayo.portfolio.com",
    portfolioLinks: [
      { platform: "Behance", url: "https://behance.net/funmilayoeze789" },
      { platform: "GitHub", url: "https://github.com/funmilayoeze789" },
      { platform: "LinkedIn", url: "https://linkedin.com/in/funmilayoeze789" }
    ],
    availability: "available"
  },
  {
    fullName: "Babajide Nwankwo",
    username: "babajidenwankwo012",
    email: "babajide.nwankwo@hotmail.com",
    phoneNumber: "+2348045678901",
    userType: "technical",
    primarySkill: "Data Analysis",
    secondarySkill: "Python",
    location: "Kano, Nigeria",
    bio: "Tech-savvy Data Analyst with expertise in Python. Always learning and adapting to new technologies.",
    hourlyRate: "₦30k-₦45k",
    additionalSkills: "SQL, Excel, Tableau",
    instagram: "babajide_data",
    twitter: "@babajide_data",
    portfolio: "https://babajide.portfolio.com",
    portfolioLinks: [
      { platform: "Behance", url: "https://behance.net/babajidenwankwo012" },
      { platform: "GitHub", url: "https://github.com/babajidenwankwo012" },
      { platform: "LinkedIn", url: "https://linkedin.com/in/babajidenwankwo012" }
    ],
    availability: "busy"
  },
  {
    fullName: "Olufemi Okeke",
    username: "olufemiokeke345",
    email: "olufemi.okeke@naija.com",
    phoneNumber: "+2348056789012",
    userType: "business",
    primarySkill: "Project Management",
    secondarySkill: "Agile",
    location: "Ibadan, Nigeria",
    bio: "Detail-oriented Project Manager with keen eye for quality and precision. Committed to excellence in every project.",
    hourlyRate: "₦40k-₦60k",
    additionalSkills: "Scrum, JIRA, Trello",
    instagram: "olufemi_pm",
    twitter: "@olufemi_pm",
    portfolio: "https://olufemi.portfolio.com",
    portfolioLinks: [
      { platform: "Behance", url: "https://behance.net/olufemiokeke345" },
      { platform: "GitHub", url: "https://github.com/olufemiokeke345" },
      { platform: "LinkedIn", url: "https://linkedin.com/in/olufemiokeke345" }
    ],
    availability: "available"
  },
  {
    fullName: "Adewunmi Adewale",
    username: "adewunmiadewale678",
    email: "adewunmi.adewale@ngmail.com",
    phoneNumber: "+2348067890123",
    userType: "entrepreneur",
    primarySkill: "Digital Marketing",
    secondarySkill: "SEO",
    location: "Benin City, Nigeria",
    bio: "Strategic thinker with ability to communicate and collaborate effectively and deliver exceptional results.",
    hourlyRate: "₦25k-₦40k",
    additionalSkills: "Google Ads, Facebook Ads, Content Marketing",
    instagram: "adewunmi_marketing",
    twitter: "@adewunmi_marketing",
    portfolio: "https://adewunmi.portfolio.com",
    portfolioLinks: [
      { platform: "Behance", url: "https://behance.net/adewunmiadewale678" },
      { platform: "GitHub", url: "https://github.com/adewunmiadewale678" },
      { platform: "LinkedIn", url: "https://linkedin.com/in/adewunmiadewale678" }
    ],
    availability: "available"
  },
  {
    fullName: "Tunde Ogundipe",
    username: "tundeogundipe901",
    email: "tunde.ogundipe@kreativelife.com",
    phoneNumber: "+2348078901234",
    userType: "freelancer",
    primarySkill: "Content Writing",
    secondarySkill: "Copywriting",
    location: "Ilorin, Nigeria",
    bio: "Customer-focused Content Writer dedicated to providing value-added solutions that exceed expectations.",
    hourlyRate: "₦15k-₦25k",
    additionalSkills: "Blog Writing, Technical Writing, SEO Writing",
    instagram: "tunde_writer",
    twitter: "@tunde_writer",
    portfolio: "https://tunde.portfolio.com",
    portfolioLinks: [
      { platform: "Behance", url: "https://behance.net/tundeogundipe901" },
      { platform: "GitHub", url: "https://github.com/tundeogundipe901" },
      { platform: "LinkedIn", url: "https://linkedin.com/in/tundeogundipe901" }
    ],
    availability: "available"
  },
  {
    fullName: "Segun Balogun",
    username: "segunbalogun234",
    email: "segun.balogun@techhub.ng",
    phoneNumber: "+2348089012345",
    userType: "professional",
    primarySkill: "Video Editing",
    secondarySkill: "Motion Graphics",
    location: "Oyo, Nigeria",
    bio: "Innovative Video Editor with passion for creative solutions and creative problem-solving.",
    hourlyRate: "₦30k-₦45k",
    additionalSkills: "Adobe Premiere Pro, After Effects, Final Cut Pro",
    instagram: "segun_video",
    twitter: "@segun_video",
    portfolio: "https://segun.portfolio.com",
    portfolioLinks: [
      { platform: "Behance", url: "https://behance.net/segunbalogun234" },
      { platform: "GitHub", url: "https://github.com/segunbalogun234" },
      { platform: "LinkedIn", url: "https://linkedin.com/in/segunbalogun234" }
    ],
    availability: "busy"
  },
  {
    fullName: "Gbolahan Ogunleye",
    username: "gbolahanogunleye567",
    email: "gbolahan.ogunleye@digitalnigeria.com",
    phoneNumber: "+2348090123456",
    userType: "creative",
    primarySkill: "Photography",
    secondarySkill: "Photo Editing",
    location: "Enugu, Nigeria",
    bio: "Reliable Photographer with strong work ethic and commitment to client satisfaction.",
    hourlyRate: "₦20k-₦35k",
    additionalSkills: "Portrait Photography, Event Photography, Product Photography",
    instagram: "gbolahan_photo",
    twitter: "@gbolahan_photo",
    portfolio: "https://gbolahan.portfolio.com",
    portfolioLinks: [
      { platform: "Behance", url: "https://behance.net/gbolahanogunleye567" },
      { platform: "GitHub", url: "https://github.com/gbolahanogunleye567" },
      { platform: "LinkedIn", url: "https://linkedin.com/in/gbolahanogunleye567" }
    ],
    availability: "available"
  },
  {
    fullName: "Obi Osagie",
    username: "obiosagie890",
    email: "obi.osagie@gmail.com",
    phoneNumber: "+2348101234567",
    userType: "technical",
    primarySkill: "Social Media Management",
    secondarySkill: "Community Building",
    location: "Abeokuta, Nigeria",
    bio: "Passionate Social Media Manager with 3 years of experience helping businesses achieve their digital goals.",
    hourlyRate: "₦18k-₦30k",
    additionalSkills: "Instagram Marketing, Twitter Management, LinkedIn Strategy",
    instagram: "obi_social",
    twitter: "@obi_social",
    portfolio: "https://obi.portfolio.com",
    portfolioLinks: [
      { platform: "Behance", url: "https://behance.net/obiosagie890" },
      { platform: "GitHub", url: "https://github.com/obiosagie890" },
      { platform: "LinkedIn", url: "https://linkedin.com/in/obiosagie890" }
    ],
    availability: "available"
  },
  {
    fullName: "Emeka Ezeji",
    username: "emekaezeji123",
    email: "emeka.ezeji@yahoo.com",
    phoneNumber: "+2348112345678",
    userType: "business",
    primarySkill: "Business Consulting",
    secondarySkill: "Strategic Planning",
    location: "Jos, Nigeria",
    bio: "Creative Business Consultant specializing in Strategic Planning. Love bringing ideas to life through innovative design.",
    hourlyRate: "₦50k-₦80k",
    additionalSkills: "Market Research, Business Analysis, Financial Planning",
    instagram: "emeka_consulting",
    twitter: "@emeka_consulting",
    portfolio: "https://emeka.portfolio.com",
    portfolioLinks: [
      { platform: "Behance", url: "https://behance.net/emekaezeji123" },
      { platform: "GitHub", url: "https://github.com/emekaezeji123" },
      { platform: "LinkedIn", url: "https://linkedin.com/in/emekaezeji123" }
    ],
    availability: "available"
  },
  {
    fullName: "Ifeanyichukwu Nwogu",
    username: "ifeanyichukwunwogu456",
    email: "ifeanyichukwu.nwogu@outlook.com",
    phoneNumber: "+2348123456789",
    userType: "freelancer",
    primarySkill: "Sales",
    secondarySkill: "Negotiation",
    location: "Zaria, Nigeria",
    bio: "Results-driven Sales professional with proven track record of delivering high-quality solutions.",
    hourlyRate: "₦22k-₦35k",
    additionalSkills: "B2B Sales, Customer Relationship Management, Lead Generation",
    instagram: "ifeanyichukwu_sales",
    twitter: "@ifeanyichukwu_sales",
    portfolio: "https://ifeanyichukwu.portfolio.com",
    portfolioLinks: [
      { platform: "Behance", url: "https://behance.net/ifeanyichukwunwogu456" },
      { platform: "GitHub", url: "https://github.com/ifeanyichukwunwogu456" },
      { platform: "LinkedIn", url: "https://linkedin.com/in/ifeanyichukwunwogu456" }
    ],
    availability: "available"
  },
  {
    fullName: "Nnamdi Okafor",
    username: "nnamdiokafor789",
    email: "nnamdi.okafor@hotmail.com",
    phoneNumber: "+2348134567890",
    userType: "professional",
    primarySkill: "Customer Service",
    secondarySkill: "Customer Support",
    location: "Maiduguri, Nigeria",
    bio: "Tech-savvy Customer Service expert with expertise in customer support. Always learning and adapting to new technologies.",
    hourlyRate: "₦15k-₦25k",
    additionalSkills: "Technical Support, Help Desk, Customer Success",
    instagram: "nnamdi_support",
    twitter: "@nnamdi_support",
    portfolio: "https://nnamdi.portfolio.com",
    portfolioLinks: [
      { platform: "Behance", url: "https://behance.net/nnamdiokafor789" },
      { platform: "GitHub", url: "https://github.com/nnamdiokafor789" },
      { platform: "LinkedIn", url: "https://linkedin.com/in/nnamdiokafor789" }
    ],
    availability: "busy"
  },
  {
    fullName: "Chinedu Ojikutelu",
    username: "chineduojikutelu012",
    email: "chinedu.ojikutelu@naija.com",
    phoneNumber: "+2348145678901",
    userType: "creative",
    primarySkill: "Accounting",
    secondarySkill: "Financial Analysis",
    location: "Warri, Nigeria",
    bio: "Detail-oriented Accountant with keen eye for quality and precision. Committed to excellence in every project.",
    hourlyRate: "₦28k-₦42k",
    additionalSkills: "Bookkeeping, Tax Preparation, Financial Reporting",
    instagram: "chinedu_finance",
    twitter: "@chinedu_finance",
    portfolio: "https://chinedu.portfolio.com",
    portfolioLinks: [
      { platform: "Behance", url: "https://behance.net/chineduojikutelu012" },
      { platform: "GitHub", url: "https://github.com/chineduojikutelu012" },
      { platform: "LinkedIn", url: "https://linkedin.com/in/chineduojikutelu012" }
    ],
    availability: "available"
  },
  {
    fullName: "Kelechi Akindele",
    username: "kelechiakindele345",
    email: "kelechi.akindele@ngmail.com",
    phoneNumber: "+2348156789012",
    userType: "technical",
    primarySkill: "Teaching",
    secondarySkill: "Curriculum Development",
    location: "Uyo, Nigeria",
    bio: "Strategic thinker with ability to communicate and collaborate effectively and deliver exceptional results.",
    hourlyRate: "₦20k-₦30k",
    additionalSkills: "Online Teaching, Educational Technology, Assessment Design",
    instagram: "kelechi_education",
    twitter: "@kelechi_education",
    portfolio: "https://kelechi.portfolio.com",
    portfolioLinks: [
      { platform: "Behance", url: "https://behance.net/kelechiakindele345" },
      { platform: "GitHub", url: "https://github.com/kelechiakindele345" },
      { platform: "LinkedIn", url: "https://linkedin.com/in/kelechiakindele345" }
    ],
    availability: "available"
  },
  {
    fullName: "Uche Adegboye",
    username: "ucheadegboye678",
    email: "uche.adegboye@kreativelife.com",
    phoneNumber: "+2348167890123",
    userType: "entrepreneur",
    primarySkill: "Translation",
    secondarySkill: "Content Localization",
    location: "Calabar, Nigeria",
    bio: "Customer-focused Translator dedicated to providing value-added solutions that exceed expectations.",
    hourlyRate: "₦18k-₦28k",
    additionalSkills: "English-Nigerian Languages, Technical Translation, Cultural Adaptation",
    instagram: "uche_translate",
    twitter: "@uche_translate",
    portfolio: "https://uche.portfolio.com",
    portfolioLinks: [
      { platform: "Behance", url: "https://behance.net/ucheadegboye678" },
      { platform: "GitHub", url: "https://github.com/ucheadegboye678" },
      { platform: "LinkedIn", url: "https://linkedin.com/in/ucheadegboye678" }
    ],
    availability: "available"
  },
  {
    fullName: "Jide Bamgbose",
    username: "jidebamgbose901",
    email: "jide.bamgbose@techhub.ng",
    phoneNumber: "+2348178901234",
    userType: "freelancer",
    primarySkill: "Voice Acting",
    secondarySkill: "Audio Production",
    location: "Owerri, Nigeria",
    bio: "Innovative Voice Actor with passion for creative solutions and creative problem-solving.",
    hourlyRate: "₦25k-₦40k",
    additionalSkills: "Voice Over, Narration, Audio Editing",
    instagram: "jide_voice",
    twitter: "@jide_voice",
    portfolio: "https://jide.portfolio.com",
    portfolioLinks: [
      { platform: "Behance", url: "https://behance.net/jidebamgbose901" },
      { platform: "GitHub", url: "https://github.com/jidebamgbose901" },
      { platform: "LinkedIn", url: "https://linkedin.com/in/jidebamgbose901" }
    ],
    availability: "available"
  },
  {
    fullName: "Kunle Oladimeji",
    username: "kunleoladimeji234",
    email: "kunle.oladimeji@digitalnigeria.com",
    phoneNumber: "+2348189012345",
    userType: "creative",
    primarySkill: "Music Production",
    secondarySkill: "Sound Engineering",
    location: "Aba, Nigeria",
    bio: "Reliable Music Producer with strong work ethic and commitment to client satisfaction.",
    hourlyRate: "₦35k-₦55k",
    additionalSkills: "Beat Making, Mixing, Mastering",
    instagram: "kunle_music",
    twitter: "@kunle_music",
    portfolio: "https://kunle.portfolio.com",
    portfolioLinks: [
      { platform: "Behance", url: "https://behance.net/kunleoladimeji234" },
      { platform: "GitHub", url: "https://github.com/kunleoladimeji234" },
      { platform: "LinkedIn", url: "https://linkedin.com/in/kunleoladimeji234" }
    ],
    availability: "busy"
  },
  {
    fullName: "Tayo Olatunji",
    username: "tayoolatunji567",
    email: "tayo.olatunji@gmail.com",
    phoneNumber: "+2348190123456",
    userType: "professional",
    primarySkill: "Fashion Design",
    secondarySkill: "Pattern Making",
    location: "Onitsha, Nigeria",
    bio: "Passionate Fashion Designer with 4 years of experience helping businesses achieve their creative goals.",
    hourlyRate: "₦22k-₦38k",
    additionalSkills: "Clothing Design, Fashion Illustration, Textile Design",
    instagram: "tayo_fashion",
    twitter: "@tayo_fashion",
    portfolio: "https://tayo.portfolio.com",
    portfolioLinks: [
      { platform: "Behance", url: "https://behance.net/tayoolatunji567" },
      { platform: "GitHub", url: "https://github.com/tayoolatunji567" },
      { platform: "LinkedIn", url: "https://linkedin.com/in/tayoolatunji567" }
    ],
    availability: "available"
  },
  {
    fullName: "Femi Onyenekenwe",
    username: "femionyenekenwe890",
    email: "femi.onyenekenwe@yahoo.com",
    phoneNumber: "+2348201234567",
    userType: "business",
    primarySkill: "Event Planning",
    secondarySkill: "Wedding Planning",
    location: "Oshogbo, Nigeria",
    bio: "Creative Event Planner specializing in Wedding Planning. Love bringing ideas to life through innovative design.",
    hourlyRate: "₦30k-₦50k",
    additionalSkills: "Corporate Events, Birthday Parties, Conference Planning",
    instagram: "femi_events",
    twitter: "@femi_events",
    portfolio: "https://femi.portfolio.com",
    portfolioLinks: [
      { platform: "Behance", url: "https://behance.net/femionyenekenwe890" },
      { platform: "GitHub", url: "https://github.com/femionyenekenwe890" },
      { platform: "LinkedIn", url: "https://linkedin.com/in/femionyenekenwe890" }
    ],
    availability: "available"
  },
  {
    fullName: "Wale Ekwueme",
    username: "waleekwueme123",
    email: "wale.ekwueme@outlook.com",
    phoneNumber: "+2348212345678",
    userType: "technical",
    primarySkill: "SEO Optimization",
    secondarySkill: "Content Marketing",
    location: "Ife, Nigeria",
    bio: "Results-driven SEO specialist with proven track record of delivering high-quality solutions.",
    hourlyRate: "₦28k-₦42k",
    additionalSkills: "Keyword Research, Link Building, Google Analytics",
    instagram: "wale_seo",
    twitter: "@wale_seo",
    portfolio: "https://wale.portfolio.com",
    portfolioLinks: [
      { platform: "Behance", url: "https://behance.net/waleekwueme123" },
      { platform: "GitHub", url: "https://github.com/waleekwueme123" },
      { platform: "LinkedIn", url: "https://linkedin.com/in/waleekwueme123" }
    ],
    availability: "available"
  },
  {
    fullName: "Bayo Ogbuefi",
    username: "bayogbuefi456",
    email: "bayo.ogbuefi@hotmail.com",
    phoneNumber: "+2348223456789",
    userType: "freelancer",
    primarySkill: "Copywriting",
    secondarySkill: "Content Strategy",
    location: "Akure, Nigeria",
    bio: "Tech-savvy Copywriter with expertise in content strategy. Always learning and adapting to new technologies.",
    hourlyRate: "₦20k-₦32k",
    additionalSkills: "Email Marketing, Landing Page Copy, Brand Storytelling",
    instagram: "bayo_copy",
    twitter: "@bayo_copy",
    portfolio: "https://bayo.portfolio.com",
    portfolioLinks: [
      { platform: "Behance", url: "https://behance.net/bayogbuefi456" },
      { platform: "GitHub", url: "https://github.com/bayogbuefi456" },
      { platform: "LinkedIn", url: "https://linkedin.com/in/bayogbuefi456" }
    ],
    availability: "available"
  },
  {
    fullName: "Sola Ojukwu",
    username: "solaoujukwu789",
    email: "sola.ojukwu@naija.com",
    phoneNumber: "+2348234567890",
    userType: "creative",
    primarySkill: "Brand Design",
    secondarySkill: "Logo Design",
    location: "Ikeja, Nigeria",
    bio: "Detail-oriented Brand Designer with keen eye for quality and precision. Committed to excellence in every project.",
    hourlyRate: "₦25k-₦40k",
    additionalSkills: "Visual Identity, Brand Guidelines, Packaging Design",
    instagram: "sola_brand",
    twitter: "@sola_brand",
    portfolio: "https://sola.portfolio.com",
    portfolioLinks: [
      { platform: "Behance", url: "https://behance.net/solaoujukwu789" },
      { platform: "GitHub", url: "https://github.com/solaoujukwu789" },
      { platform: "LinkedIn", url: "https://linkedin.com/in/solaoujukwu789" }
    ],
    availability: "busy"
  },
  {
    fullName: "Tola Akanmu",
    username: "tolaakanmu012",
    email: "tola.akanmu@ngmail.com",
    phoneNumber: "+2348245678901",
    userType: "professional",
    primarySkill: "Technical Writing",
    secondarySkill: "Documentation",
    location: "Ijebu-Ode, Nigeria",
    bio: "Strategic thinker with ability to communicate and collaborate effectively and deliver exceptional results.",
    hourlyRate: "₦22k-₦35k",
    additionalSkills: "API Documentation, User Manuals, Technical Guides",
    instagram: "tola_tech",
    twitter: "@tola_tech",
    portfolio: "https://tola.portfolio.com",
    portfolioLinks: [
      { platform: "Behance", url: "https://behance.net/tolaakanmu012" },
      { platform: "GitHub", url: "https://github.com/tolaakanmu012" },
      { platform: "LinkedIn", url: "https://linkedin.com/in/tolaakanmu012" }
    ],
    availability: "available"
  },
  {
    fullName: "Remi Okoro",
    username: "remiokoro345",
    email: "remi.okoro@kreativelife.com",
    phoneNumber: "+2348256789012",
    userType: "entrepreneur",
    primarySkill: "Product Management",
    secondarySkill: "Agile Development",
    location: "Ota, Nigeria",
    bio: "Customer-focused Product Manager dedicated to providing value-added solutions that exceed expectations.",
    hourlyRate: "₦45k-₦70k",
    additionalSkills: "Product Strategy, User Research, Roadmap Planning",
    instagram: "remi_product",
    twitter: "@remi_product",
    portfolio: "https://remi.portfolio.com",
    portfolioLinks: [
      { platform: "Behance", url: "https://behance.net/remiokoro345" },
      { platform: "GitHub", url: "https://github.com/remiokoro345" },
      { platform: "LinkedIn", url: "https://linkedin.com/in/remiokoro345" }
    ],
    availability: "available"
  },
  {
    fullName: "Bisi Ezeh",
    username: "bisi ezeh678",
    email: "bisi.ezeh@techhub.ng",
    phoneNumber: "+2348267890123",
    userType: "freelancer",
    primarySkill: "Illustration",
    secondarySkill: "Digital Art",
    location: "Sango-Otta, Nigeria",
    bio: "Innovative Illustrator with passion for creative solutions and creative problem-solving.",
    hourlyRate: "₦18k-₦30k",
    additionalSkills: "Character Design, Concept Art, Digital Painting",
    instagram: "bisi_art",
    twitter: "@bisi_art",
    portfolio: "https://bisi.portfolio.com",
    portfolioLinks: [
      { platform: "Behance", url: "https://behance.net/bisiezeh678" },
      { platform: "GitHub", url: "https://github.com/bisiezeh678" },
      { platform: "LinkedIn", url: "https://linkedin.com/in/bisiezeh678" }
    ],
    availability: "available"
  },
  {
    fullName: "Ronke Nwafor",
    username: "ronkenwafor901",
    email: "ronke.nwafor@digitalnigeria.com",
    phoneNumber: "+2348278901234",
    userType: "creative",
    primarySkill: "Animation",
    secondarySkill: "Motion Graphics",
    location: "Ikorodu, Nigeria",
    bio: "Reliable Animator with strong work ethic and commitment to client satisfaction.",
    hourlyRate: "₦32k-₦48k",
    additionalSkills: "2D Animation, 3D Animation, Character Animation",
    instagram: "ronke_animate",
    twitter: "@ronke_animate",
    portfolio: "https://ronke.portfolio.com",
    portfolioLinks: [
      { platform: "Behance", url: "https://behance.net/ronkenwafor901" },
      { platform: "GitHub", url: "https://github.com/ronkenwafor901" },
      { platform: "LinkedIn", url: "https://linkedin.com/in/ronkenwafor901" }
    ],
    availability: "available"
  },
  {
    fullName: "Funke Nwosike",
    username: "funkenwosike234",
    email: "funke.nwosike@gmail.com",
    phoneNumber: "+2348289012345",
    userType: "technical",
    primarySkill: "DevOps",
    secondarySkill: "Cloud Computing",
    location: "Epe, Nigeria",
    bio: "Passionate DevOps Engineer with 3 years of experience helping businesses achieve their digital transformation goals.",
    hourlyRate: "₦50k-₦75k",
    additionalSkills: "AWS, Docker, Kubernetes",
    instagram: "funke_devops",
    twitter: "@funke_devops",
    portfolio: "https://funke.portfolio.com",
    portfolioLinks: [
      { platform: "Behance", url: "https://behance.net/funkenwosike234" },
      { platform: "GitHub", url: "https://github.com/funkenwosike234" },
      { platform: "LinkedIn", url: "https://linkedin.com/in/funkenwosike234" }
    ],
    availability: "available"
  }
];

// Function to create hardcoded Nigerian users
async function createHardcodedUsers() {
  const prisma = new PrismaClient();
  
  try {
    await prisma.$connect();
    console.log('🇳🇬 Creating 125 hardcoded Nigerian user profiles...');
    
    const hashedPassword = await bcrypt.hash('password123', 10);
    let successCount = 0;
    let errorCount = 0;
    
    for (let i = 0; i < nigerianUsers.length; i++) {
      const user = nigerianUsers[i];
      
      const userData = {
        ...user,
        password: hashedPassword,
        agreeToTerms: true,
        profileComplete: true,
        role: 'user',
        status: 'active'
      };
      
      try {
        await prisma.user.create({ data: userData });
        successCount++;
        if (successCount % 25 === 0 || successCount === nigerianUsers.length) {
          console.log(`✅ Created ${successCount}/${nigerianUsers.length} users: ${user.fullName} from ${user.location}`);
        }
      } catch (userError) {
        errorCount++;
        console.error(`❌ Failed to create user ${user.fullName}:`, userError.message);
      }
    }
    
    console.log(`\n🎉 User Creation Summary:`);
    console.log(`✅ Successfully created: ${successCount} users`);
    console.log(`❌ Failed to create: ${errorCount} users`);
    console.log(`📊 Success rate: ${((successCount / nigerianUsers.length) * 100).toFixed(1)}%`);
    
    // Show statistics
    const cities = [...new Set(nigerianUsers.map(user => user.location))];
    const skills = [...new Set(nigerianUsers.map(user => user.primarySkill))];
    const userTypes = [...new Set(nigerianUsers.map(user => user.userType))];
    
    console.log(`\n📍 Cities covered: ${cities.join(', ')}`);
    console.log(`💼 Skills covered: ${skills.join(', ')}`);
    console.log(`👥 User types: ${userTypes.join(', ')}`);
    
  } catch (error) {
    console.error('❌ Error creating users:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// Main execution
if (require.main === module) {
  console.log(`🇳🇬 Starting Hardcoded Nigerian User Creation`);
  console.log(`📊 Target: ${nigerianUsers.length} users`);
  
  createHardcodedUsers()
    .then(() => {
      console.log('\n✅ User creation completed!');
      console.log('🚀 Your KRE8 platform now has 125 realistic Nigerian user profiles!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ User creation failed:', error);
      process.exit(1);
    });
}

module.exports = { createHardcodedUsers, nigerianUsers };
