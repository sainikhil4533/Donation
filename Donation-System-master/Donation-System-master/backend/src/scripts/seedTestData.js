/**
 * Seed Test Users Script
 * Creates test users in Qdrant for hackathon demo
 */

require('dotenv').config();
const { initializeDatabase, UserRepository, CampaignRepository } = require('../config/database');
const bcrypt = require('bcrypt');
const { v4: uuidv4 } = require('uuid');

async function seedTestData() {
  console.log('🌱 Seeding test data to Qdrant...\n');
  
  // Initialize database
  await initializeDatabase();
  
  // Test users to create
  const testUsers = [
    {
      id: 'admin-001',
      name: 'Admin User',
      email: 'admin@demo.com',
      password: 'admin123',
      role: 'admin'
    },
    {
      id: 'donor-001',
      name: 'John Donor',
      email: 'donor@demo.com',
      password: 'donor123',
      role: 'donor'
    },
    {
      id: 'helper-001',
      name: 'Jane Helper',
      email: 'helper@demo.com',
      password: 'helper123',
      role: 'helper'
    },
    {
      id: 'org-001',
      name: 'NGO Organization',
      email: 'org@demo.com',
      password: 'org123',
      role: 'organization'
    }
  ];

  // Create users
  console.log('👤 Creating test users...');
  for (const user of testUsers) {
    try {
      const hashedPassword = await bcrypt.hash(user.password, 10);
      await UserRepository.create({
        ...user,
        id: uuidv4(), // Use proper UUID
        password: hashedPassword,
        verified: true,
        isVerified: true,
        createdAt: new Date().toISOString()
      }, `${user.name} ${user.email} ${user.role}`);
      console.log(`   ✅ Created user: ${user.email}`);
    } catch (error) {
      if (error.message.includes('already exists')) {
        console.log(`   ⏭️  User ${user.email} already exists`);
      } else {
        console.log(`   ❌ Error creating ${user.email}: ${error.message}`);
      }
    }
  }

  // Test campaigns to create
  const testCampaigns = [
    {
      id: 'campaign-001',
      title: 'Help Children Get Education',
      description: 'Support underprivileged children in getting quality education. Every child deserves to learn and grow.',
      category: 'Education',
      goalAmount: 50000,
      currentAmount: 15000,
      status: 'approved',
      createdBy: 'donor-001',
      imageUrl: 'https://images.unsplash.com/photo-1509062522246-3755977927d7?w=800'
    },
    {
      id: 'campaign-002',
      title: 'Medical Emergency Fund',
      description: 'Emergency medical assistance for families who cannot afford healthcare treatment. Help save lives.',
      category: 'Medical',
      goalAmount: 100000,
      currentAmount: 45000,
      status: 'approved',
      createdBy: 'org-001'
    },
    {
      id: 'campaign-003',
      title: 'Clean Water for Villages',
      description: 'Providing clean drinking water to rural communities. Water is essential for healthy life.',
      category: 'Environment',
      goalAmount: 75000,
      currentAmount: 30000,
      status: 'approved',
      createdBy: 'org-001'
    },
    {
      id: 'campaign-004',
      title: 'Food for the Hungry',
      description: 'Daily meals for homeless and hungry people. No one should sleep with an empty stomach.',
      category: 'Food',
      goalAmount: 25000,
      currentAmount: 18000,
      status: 'approved',
      createdBy: 'donor-001'
    },
    {
      id: 'campaign-005',
      title: 'Animal Rescue Shelter',
      description: 'Help abandoned animals find loving homes. Every pet deserves care and love.',
      category: 'Animals',
      goalAmount: 30000,
      currentAmount: 8500,
      status: 'approved',
      createdBy: 'helper-001'
    }
  ];

  // Create campaigns
  console.log('\n📢 Creating test campaigns...');
  for (const campaign of testCampaigns) {
    try {
      const existing = await CampaignRepository.findById(campaign.id);
      if (existing) {
        console.log(`   ⏭️  Campaign "${campaign.title}" already exists`);
        continue;
      }

      await CampaignRepository.create({
        ...campaign,
        createdAt: new Date().toISOString()
      }, `${campaign.title} ${campaign.description} ${campaign.category}`);
      console.log(`   ✅ Created campaign: ${campaign.title}`);
    } catch (error) {
      console.log(`   ❌ Error creating campaign: ${error.message}`);
    }
  }

  console.log('\n✅ Seeding complete!\n');
  console.log('━'.repeat(50));
  console.log('📌 TEST CREDENTIALS:');
  console.log('━'.repeat(50));
  console.log('   Admin:  admin@demo.com / admin123');
  console.log('   Donor:  donor@demo.com / donor123');
  console.log('   Helper: helper@demo.com / helper123');
  console.log('   Org:    org@demo.com / org123');
  console.log('━'.repeat(50));

  process.exit(0);
}

seedTestData().catch(err => {
  console.error('❌ Seeding failed:', err);
  process.exit(1);
});
