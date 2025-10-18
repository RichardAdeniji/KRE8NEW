const { PrismaClient } = require('@prisma/client');
const fs = require('fs');
const path = require('path');

// Create two Prisma clients - one for SQLite (source) and one for PostgreSQL (destination)
const sqliteClient = new PrismaClient({
  datasources: {
    db: {
      url: "file:./dev.db"
    }
  }
});

const postgresClient = new PrismaClient({
  datasources: {
    db: {
      url: process.env.DATABASE_URL || "postgresql://kre8db_jebu_user:uzG5LGLHgH0odmCM7ldltOmDmsLWYy7M@dpg-d3no5o7diees73dsve5g-a.oregon-postgres.render.com/kre8db_jebu"
    }
  }
});

async function migrateData() {
  try {
    console.log('🚀 Starting data migration from SQLite to PostgreSQL...');
    
    // Connect to both databases
    await sqliteClient.$connect();
    console.log('✅ Connected to SQLite database');
    
    await postgresClient.$connect();
    console.log('✅ Connected to PostgreSQL database');
    
    // Migrate Users
    console.log('📦 Migrating users...');
    const users = await sqliteClient.user.findMany();
    console.log(`Found ${users.length} users to migrate`);
    
    for (const user of users) {
      try {
        await postgresClient.user.upsert({
          where: { id: user.id },
          update: user,
          create: user
        });
        console.log(`✅ Migrated user: ${user.fullName} (${user.email})`);
      } catch (error) {
        console.error(`❌ Error migrating user ${user.email}:`, error.message);
      }
    }
    
    // Migrate Gigs
    console.log('📦 Migrating gigs...');
    const gigs = await sqliteClient.gig.findMany();
    console.log(`Found ${gigs.length} gigs to migrate`);
    
    for (const gig of gigs) {
      try {
        await postgresClient.gig.upsert({
          where: { id: gig.id },
          update: gig,
          create: gig
        });
        console.log(`✅ Migrated gig: ${gig.title}`);
      } catch (error) {
        console.error(`❌ Error migrating gig ${gig.title}:`, error.message);
      }
    }
    
    // Migrate Saved Gigs
    console.log('📦 Migrating saved gigs...');
    const savedGigs = await sqliteClient.savedGig.findMany();
    console.log(`Found ${savedGigs.length} saved gigs to migrate`);
    
    for (const savedGig of savedGigs) {
      try {
        await postgresClient.savedGig.upsert({
          where: { 
            userId_gigId: {
              userId: savedGig.userId,
              gigId: savedGig.gigId
            }
          },
          update: savedGig,
          create: savedGig
        });
        console.log(`✅ Migrated saved gig: ${savedGig.id}`);
      } catch (error) {
        console.error(`❌ Error migrating saved gig ${savedGig.id}:`, error.message);
      }
    }
    
    // Migrate Gig Applications
    console.log('📦 Migrating gig applications...');
    const applications = await sqliteClient.gigApplication.findMany();
    console.log(`Found ${applications.length} applications to migrate`);
    
    for (const application of applications) {
      try {
        await postgresClient.gigApplication.upsert({
          where: { 
            gigId_applicantId: {
              gigId: application.gigId,
              applicantId: application.applicantId
            }
          },
          update: application,
          create: application
        });
        console.log(`✅ Migrated application: ${application.id}`);
      } catch (error) {
        console.error(`❌ Error migrating application ${application.id}:`, error.message);
      }
    }
    
    // Migrate Notifications
    console.log('📦 Migrating notifications...');
    const notifications = await sqliteClient.notification.findMany();
    console.log(`Found ${notifications.length} notifications to migrate`);
    
    for (const notification of notifications) {
      try {
        await postgresClient.notification.upsert({
          where: { id: notification.id },
          update: notification,
          create: notification
        });
        console.log(`✅ Migrated notification: ${notification.id}`);
      } catch (error) {
        console.error(`❌ Error migrating notification ${notification.id}:`, error.message);
      }
    }
    
    console.log('🎉 Data migration completed successfully!');
    console.log('📊 Migration Summary:');
    console.log(`   - Users: ${users.length}`);
    console.log(`   - Gigs: ${gigs.length}`);
    console.log(`   - Saved Gigs: ${savedGigs.length}`);
    console.log(`   - Applications: ${applications.length}`);
    console.log(`   - Notifications: ${notifications.length}`);
    
  } catch (error) {
    console.error('❌ Migration failed:', error);
  } finally {
    await sqliteClient.$disconnect();
    await postgresClient.$disconnect();
  }
}

// Run migration if called directly
if (require.main === module) {
  migrateData();
}

module.exports = { migrateData };
