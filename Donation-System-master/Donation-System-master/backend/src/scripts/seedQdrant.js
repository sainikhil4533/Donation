/**
 * Qdrant Seed Script - Populate initial data in Qdrant Vector Database
 * Run with: node src/scripts/seedQdrant.js
 */

require('dotenv').config();
const bcrypt = require('bcrypt');
const { v4: uuidv4 } = require('uuid');
const { connectQdrant, qdrantClient, COLLECTIONS, VECTOR_SIZE } = require('../config/qdrantDB');
const { generateEmbedding } = require('../services/embeddingService');

// Sample data
const sampleUsers = [
  {
    id: uuidv4(),
    name: 'Admin User',
    email: 'admin@example.com',
    password: 'admin123',
    role: 'admin',
    verified: true
  },
  {
    id: uuidv4(),
    name: 'John Donor',
    email: 'donor@example.com',
    password: 'donor123',
    role: 'donor',
    verified: true
  },
  {
    id: uuidv4(),
    name: 'Helper Jane',
    email: 'helper@example.com',
    password: 'helper123',
    role: 'helper',
    verified: true
  },
  {
    id: uuidv4(),
    name: 'Org Receiver',
    email: 'org@example.com',
    password: 'org123',
    role: 'organization',
    isVerified: true
  }
];

const sampleCampaigns = [
  {
    id: uuidv4(),
    title: 'Help Children Get Education',
    description: 'Support underprivileged children in getting quality education. Every child deserves the right to learn and grow.',
    category: 'Education',
    goalAmount: 50000,
    currentAmount: 12500,
    status: 'approved',
    imageUrl: 'https://images.unsplash.com/photo-1509062522246-3755977927d7?w=800'
  },
  {
    id: uuidv4(),
    title: 'Medical Emergency Fund',
    description: 'Emergency medical fund for families who cannot afford healthcare. Help save lives today.',
    category: 'Medical',
    goalAmount: 100000,
    currentAmount: 45000,
    status: 'approved',
    imageUrl: 'https://images.unsplash.com/photo-1538108149393-fbbd81895907?w=800'
  },
  {
    id: uuidv4(),
    title: 'Clean Water Initiative',
    description: 'Providing clean drinking water to rural villages. Water is life - help us bring it to those in need.',
    category: 'Environment',
    goalAmount: 75000,
    currentAmount: 30000,
    status: 'approved',
    imageUrl: 'https://images.unsplash.com/photo-1544027993-37dbfe43562a?w=800'
  },
  {
    id: uuidv4(),
    title: 'Food for the Hungry',
    description: 'Daily meals program for homeless and hungry individuals. No one should go to bed hungry.',
    category: 'Food',
    goalAmount: 25000,
    currentAmount: 18000,
    status: 'approved',
    imageUrl: 'https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?w=800'
  },
  {
    id: uuidv4(),
    title: 'Animal Shelter Support',
    description: 'Help us care for abandoned and rescued animals. Every pet deserves a loving home.',
    category: 'Animals',
    goalAmount: 30000,
    currentAmount: 8500,
    status: 'approved',
    imageUrl: 'https://images.unsplash.com/photo-1601758228041-f3b2795255f1?w=800'
  },
  {
    id: uuidv4(),
    title: 'Disaster Relief Fund',
    description: 'Emergency relief for natural disaster victims. Rebuilding communities one family at a time.',
    category: 'Disaster Relief',
    goalAmount: 200000,
    currentAmount: 95000,
    status: 'approved',
    imageUrl: 'https://images.unsplash.com/photo-1469571486292-0ba58a3f068b?w=800'
  }
];

async function seedUsers() {
  console.log('\n📥 Seeding users...');
  
  for (const user of sampleUsers) {
    const hashedPassword = await bcrypt.hash(user.password, 10);
    const text = `${user.name} ${user.email} ${user.role}`;
    const vector = await generateEmbedding(text);
    
    await qdrantClient.upsert(COLLECTIONS.USERS, {
      wait: true,
      points: [{
        id: user.id,
        vector: vector,
        payload: {
          ...user,
          password: hashedPassword,
          createdAt: new Date().toISOString()
        }
      }]
    });
    console.log(`  ✅ Created user: ${user.email} (${user.role})`);
  }
}

async function seedCampaigns() {
  console.log('\n📥 Seeding campaigns...');
  
  for (const campaign of sampleCampaigns) {
    const text = `${campaign.title} ${campaign.description} ${campaign.category}`;
    const vector = await generateEmbedding(text);
    
    await qdrantClient.upsert(COLLECTIONS.CAMPAIGNS, {
      wait: true,
      points: [{
        id: campaign.id,
        vector: vector,
        payload: {
          ...campaign,
          createdBy: sampleUsers[1].id, // Created by donor
          createdAt: new Date().toISOString()
        }
      }]
    });
    console.log(`  ✅ Created campaign: ${campaign.title}`);
  }
}

async function seedTransactions() {
  console.log('\n📥 Seeding sample transactions...');
  
  const transactions = [
    { campaignId: sampleCampaigns[0].id, amount: 500, donorId: sampleUsers[1].id },
    { campaignId: sampleCampaigns[1].id, amount: 1000, donorId: sampleUsers[1].id },
    { campaignId: sampleCampaigns[2].id, amount: 250, donorId: sampleUsers[1].id }
  ];
  
  for (const tx of transactions) {
    const id = uuidv4();
    const text = `Donation ${tx.amount} to campaign`;
    const vector = await generateEmbedding(text);
    
    await qdrantClient.upsert(COLLECTIONS.TRANSACTIONS, {
      wait: true,
      points: [{
        id: id,
        vector: vector,
        payload: {
          ...tx,
          id: id,
          status: 'completed',
          createdAt: new Date().toISOString()
        }
      }]
    });
  }
  console.log(`  ✅ Created ${transactions.length} transactions`);
}

async function main() {
  try {
    console.log('🚀 Starting Qdrant Seed Script\n');
    console.log('━'.repeat(50));
    
    // Connect to Qdrant
    await connectQdrant();
    
    // Seed data
    await seedUsers();
    await seedCampaigns();
    await seedTransactions();
    
    console.log('\n' + '━'.repeat(50));
    console.log('✅ Seeding complete!\n');
    
    console.log('📋 Test Credentials:');
    console.log('━'.repeat(30));
    console.log('Admin:  admin@example.com / admin123');
    console.log('Donor:  donor@example.com / donor123');
    console.log('Helper: helper@example.com / helper123');
    console.log('Org:    org@example.com / org123');
    console.log('━'.repeat(30));
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Seeding failed:', error);
    process.exit(1);
  }
}

main();
