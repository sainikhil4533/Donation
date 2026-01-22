// Qdrant Vector Database Configuration
const { QdrantClient } = require('@qdrant/js-client-rest');

// Qdrant Cloud or Local configuration
const qdrantConfig = {
  url: process.env.QDRANT_URL || 'http://localhost:6333',
  apiKey: process.env.QDRANT_API_KEY || undefined, // Optional for local
};

// Initialize Qdrant client
const qdrantClient = new QdrantClient(qdrantConfig);

// Collection names
const COLLECTIONS = {
  CAMPAIGNS: 'campaigns',
  USER_PREFERENCES: 'user_preferences',
  DONATION_HISTORY: 'donation_history'
};

// Vector dimensions (for all-MiniLM-L6-v2 model)
const VECTOR_SIZE = 384;

// Initialize collections
async function initializeCollections() {
  try {
    // Check if campaigns collection exists
    const collections = await qdrantClient.getCollections();
    const existingNames = collections.collections.map(c => c.name);

    // Create campaigns collection if not exists
    if (!existingNames.includes(COLLECTIONS.CAMPAIGNS)) {
      await qdrantClient.createCollection(COLLECTIONS.CAMPAIGNS, {
        vectors: {
          size: VECTOR_SIZE,
          distance: 'Cosine'
        }
      });
      console.log('✅ Qdrant: Created campaigns collection');
    }

    // Create user preferences collection if not exists
    if (!existingNames.includes(COLLECTIONS.USER_PREFERENCES)) {
      await qdrantClient.createCollection(COLLECTIONS.USER_PREFERENCES, {
        vectors: {
          size: VECTOR_SIZE,
          distance: 'Cosine'
        }
      });
      console.log('✅ Qdrant: Created user_preferences collection');
    }

    // Create donation history collection if not exists
    if (!existingNames.includes(COLLECTIONS.DONATION_HISTORY)) {
      await qdrantClient.createCollection(COLLECTIONS.DONATION_HISTORY, {
        vectors: {
          size: VECTOR_SIZE,
          distance: 'Cosine'
        }
      });
      console.log('✅ Qdrant: Created donation_history collection');
    }

    console.log('✅ Qdrant: All collections initialized');
    return true;
  } catch (error) {
    console.error('❌ Qdrant initialization error:', error.message);
    return false;
  }
}

module.exports = {
  qdrantClient,
  COLLECTIONS,
  VECTOR_SIZE,
  initializeCollections
};
