// Qdrant Database Configuration - Complete Vector Database Setup
const { QdrantClient } = require('@qdrant/js-client-rest');

// Qdrant Cloud configuration
const qdrantConfig = {
  url: process.env.QDRANT_URL || 'http://localhost:6333',
  apiKey: process.env.QDRANT_API_KEY || undefined,
};

// Initialize Qdrant client
let qdrantClient;
let isConnected = false;

try {
  qdrantClient = new QdrantClient(qdrantConfig);
} catch (error) {
  console.warn('⚠️ Could not initialize Qdrant client:', error.message);
}

// Collection names - All data stored in Qdrant
const COLLECTIONS = {
  USERS: 'users',
  CAMPAIGNS: 'campaigns',
  TRANSACTIONS: 'transactions',
  REQUESTS: 'requests',
  HELPERS: 'helpers',
  KYC: 'kyc',
  IMPACT_STORIES: 'impact_stories',
  BLOOD_REQUESTS: 'blood_requests',
  AUDIT_LOGS: 'audit_logs',
  NOTIFICATIONS: 'notifications',
  USER_PREFERENCES: 'user_preferences'
};

// Vector dimensions (for all-MiniLM-L6-v2 model)
const VECTOR_SIZE = 384;

// Initialize all collections
async function initializeAllCollections() {
  console.log('🔄 Initializing Qdrant collections...');
  
  try {
    const collections = await qdrantClient.getCollections();
    const existingNames = collections.collections.map(c => c.name);

    for (const [key, name] of Object.entries(COLLECTIONS)) {
      if (!existingNames.includes(name)) {
        await qdrantClient.createCollection(name, {
          vectors: {
            size: VECTOR_SIZE,
            distance: 'Cosine'
          }
        });
        console.log(`✅ Created collection: ${name}`);
      } else {
        console.log(`✓ Collection exists: ${name}`);
      }
    }

    console.log('✅ All Qdrant collections initialized');
    return true;
  } catch (error) {
    console.error('❌ Qdrant initialization error:', error.message);
    throw error;
  }
}

// Connect to Qdrant (replaces MongoDB connectDB)
async function connectQdrant() {
  try {
    if (!qdrantClient) {
      throw new Error('Qdrant client not initialized');
    }
    
    // Test connection with timeout
    const timeoutPromise = new Promise((_, reject) => 
      setTimeout(() => reject(new Error('Connection timeout')), 5000)
    );
    
    const connectionPromise = qdrantClient.getCollections();
    await Promise.race([connectionPromise, timeoutPromise]);
    
    console.log('✅ Qdrant connected successfully');
    isConnected = true;
    
    // Initialize collections
    await initializeAllCollections();
    
    return true;
  } catch (error) {
    console.error('❌ Qdrant connection failed:', error.message);
    console.log('');
    console.log('💡 To connect to Qdrant, you have two options:');
    console.log('');
    console.log('   📦 OPTION 1: Local Docker (Recommended for testing)');
    console.log('      docker run -p 6333:6333 qdrant/qdrant');
    console.log('');
    console.log('   ☁️  OPTION 2: Qdrant Cloud (Free tier)');
    console.log('      1. Sign up at: https://cloud.qdrant.io');
    console.log('      2. Create a free cluster');
    console.log('      3. Update .env with:');
    console.log('         QDRANT_URL=https://your-cluster-id.cloud.qdrant.io:6333');
    console.log('         QDRANT_API_KEY=your-api-key');
    console.log('');
    throw error;
  }
}

function getConnectionStatus() {
  return isConnected;
}

module.exports = {
  qdrantClient,
  COLLECTIONS,
  VECTOR_SIZE,
  connectQdrant,
  initializeAllCollections,
  getConnectionStatus
};
