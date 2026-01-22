/**
 * Unified Database Interface
 * Automatically switches between Qdrant and In-Memory based on availability
 */

let useInMemory = false;
let isInitialized = false;

// In-memory storage
const memoryStore = {
  users: [],
  campaigns: [],
  transactions: [],
  requests: [],
  helpers: [],
  kyc: [],
  impact_stories: [],
  blood_requests: [],
  audit_logs: [],
  notifications: [],
  user_preferences: []
};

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

const VECTOR_SIZE = 384;

// Qdrant client (will be set if available)
let qdrantClient = null;

// Simple text similarity for in-memory search
function textSimilarity(text1, text2) {
  if (!text1 || !text2) return 0;
  const words1 = text1.toLowerCase().split(/\s+/);
  const words2 = text2.toLowerCase().split(/\s+/);
  const set1 = new Set(words1);
  const set2 = new Set(words2);
  const intersection = [...set1].filter(x => set2.has(x)).length;
  const union = new Set([...set1, ...set2]).size;
  return union > 0 ? intersection / union : 0;
}

// Generate embedding (mock for in-memory)
async function generateEmbedding(text) {
  if (!useInMemory) {
    try {
      const embeddingService = require('../services/embeddingService');
      return await embeddingService.generateEmbedding(text);
    } catch (e) {
      // Fallback to mock
    }
  }
  // Return mock embedding for in-memory mode
  return new Array(VECTOR_SIZE).fill(0).map(() => Math.random() - 0.5);
}

// Initialize database
async function initializeDatabase() {
  if (isInitialized) return;
  
  try {
    const { QdrantClient } = require('@qdrant/js-client-rest');
    
    let qdrantUrl = process.env.QDRANT_URL || 'http://localhost:6333';
    const apiKey = process.env.QDRANT_API_KEY;
    
    // Log connection attempt
    console.log(`🔄 Connecting to Qdrant: ${qdrantUrl.substring(0, 50)}...`);
    
    // Fix URL format for Qdrant Cloud
    if (qdrantUrl.includes('cloud.qdrant.io')) {
      // Remove port if present for cloud URLs (cloud uses default HTTPS port)
      qdrantUrl = qdrantUrl.replace(':6333', '');
    }
    
    const config = {
      url: qdrantUrl,
      apiKey: apiKey,
      checkCompatibility: false  // Skip version check
    };
    
    qdrantClient = new QdrantClient(config);
    
    // Test connection with timeout
    const timeoutPromise = new Promise((_, reject) => 
      setTimeout(() => reject(new Error('Connection timeout after 10s')), 10000)
    );
    
    await Promise.race([qdrantClient.getCollections(), timeoutPromise]);
    
    // Initialize collections
    const collections = await qdrantClient.getCollections();
    const existingNames = collections.collections.map(c => c.name);
    
    for (const [key, name] of Object.entries(COLLECTIONS)) {
      if (!existingNames.includes(name)) {
        await qdrantClient.createCollection(name, {
          vectors: { size: VECTOR_SIZE, distance: 'Cosine' }
        });
        console.log(`  ✅ Created collection: ${name}`);
      }
    }
    
    // Create payload indexes for filtering
    console.log('📇 Creating payload indexes...');
    const indexConfigs = {
      users: ['email', 'role', 'name'],
      campaigns: ['status', 'category', 'createdBy'],
      transactions: ['campaignId', 'donorId', 'status'],
      requests: ['status', 'type', 'userId'],
      helpers: ['userId', 'status'],
      kyc: ['userId', 'status'],
      impact_stories: ['campaignId', 'userId', 'status', 'category'],
      blood_requests: ['bloodGroup', 'status', 'userId'],
      notifications: ['userId', 'read'],
      user_preferences: ['userId']
    };
    
    for (const [collectionName, fields] of Object.entries(indexConfigs)) {
      for (const field of fields) {
        try {
          await qdrantClient.createPayloadIndex(collectionName, {
            field_name: field,
            field_schema: 'keyword'
          });
        } catch (e) {
          // Index might already exist, ignore
        }
      }
    }
    console.log('  ✅ Payload indexes ready');
    
    console.log('✅ Qdrant connected successfully');
    useInMemory = false;
    
  } catch (error) {
    console.log('⚠️  Qdrant not available, using IN-MEMORY mode');
    useInMemory = true;
    await seedDemoData();
  }
  
  isInitialized = true;
}

// Seed demo data for in-memory
async function seedDemoData() {
  const bcrypt = require('bcrypt');
  const { v4: uuidv4 } = require('uuid');
  
  // Clear existing data
  Object.keys(memoryStore).forEach(key => memoryStore[key] = []);

  // Seed users
  memoryStore.users = [
    {
      id: 'admin-001',
      name: 'Admin User',
      email: 'admin@demo.com',
      password: await bcrypt.hash('admin123', 10),
      role: 'admin',
      verified: true,
      createdAt: new Date().toISOString()
    },
    {
      id: 'donor-001',
      name: 'John Donor',
      email: 'donor@demo.com',
      password: await bcrypt.hash('donor123', 10),
      role: 'donor',
      verified: true,
      createdAt: new Date().toISOString()
    },
    {
      id: 'helper-001',
      name: 'Jane Helper',
      email: 'helper@demo.com',
      password: await bcrypt.hash('helper123', 10),
      role: 'helper',
      verified: true,
      createdAt: new Date().toISOString()
    },
    {
      id: 'org-001',
      name: 'NGO Organization',
      email: 'org@demo.com',
      password: await bcrypt.hash('org123', 10),
      role: 'organization',
      isVerified: true,
      createdAt: new Date().toISOString()
    }
  ];

  // Seed campaigns
  memoryStore.campaigns = [
    {
      id: 'campaign-001',
      title: 'Help Children Get Education',
      description: 'Support underprivileged children in getting quality education. Every child deserves to learn.',
      category: 'Education',
      goalAmount: 50000,
      currentAmount: 15000,
      status: 'approved',
      createdBy: 'donor-001',
      imageUrl: 'https://images.unsplash.com/photo-1509062522246-3755977927d7?w=800',
      createdAt: new Date().toISOString()
    },
    {
      id: 'campaign-002',
      title: 'Medical Emergency Fund',
      description: 'Emergency medical assistance for families who cannot afford healthcare treatment.',
      category: 'Medical',
      goalAmount: 100000,
      currentAmount: 45000,
      status: 'approved',
      createdBy: 'org-001',
      createdAt: new Date().toISOString()
    },
    {
      id: 'campaign-003',
      title: 'Clean Water for Villages',
      description: 'Providing clean drinking water to rural communities. Water is life!',
      category: 'Environment',
      goalAmount: 75000,
      currentAmount: 30000,
      status: 'approved',
      createdBy: 'org-001',
      createdAt: new Date().toISOString()
    },
    {
      id: 'campaign-004',
      title: 'Food for the Hungry',
      description: 'Daily meals for homeless people. No one should sleep hungry.',
      category: 'Food',
      goalAmount: 25000,
      currentAmount: 18000,
      status: 'approved',
      createdBy: 'donor-001',
      createdAt: new Date().toISOString()
    },
    {
      id: 'campaign-005',
      title: 'Animal Rescue Shelter',
      description: 'Help abandoned animals find loving homes. Every pet deserves care.',
      category: 'Animals',
      goalAmount: 30000,
      currentAmount: 8500,
      status: 'approved',
      createdBy: 'helper-001',
      createdAt: new Date().toISOString()
    }
  ];

  // Seed transactions
  memoryStore.transactions = [
    { id: 'tx-001', campaignId: 'campaign-001', donorId: 'donor-001', amount: 500, status: 'completed', createdAt: new Date().toISOString() },
    { id: 'tx-002', campaignId: 'campaign-002', donorId: 'donor-001', amount: 1000, status: 'completed', createdAt: new Date().toISOString() }
  ];

  console.log('✅ Demo data loaded: 4 users, 5 campaigns, 2 transactions');
}

// Universal Repository class
class UniversalRepository {
  constructor(collectionName) {
    this.collection = collectionName;
  }

  _getStore() {
    return memoryStore[this.collection] || [];
  }

  _extractText(data) {
    const fields = ['name', 'email', 'title', 'description', 'category', 'message'];
    return fields.map(f => data[f] || '').filter(Boolean).join(' ') || 'default';
  }

  async create(data, textForEmbedding = null) {
    const { v4: uuidv4, validate: isValidUuid } = require('uuid');
    // Ensure ID is a valid UUID for Qdrant
    let id = data.id;
    if (!id || !isValidUuid(id)) {
      id = uuidv4();
    }
    const record = {
      ...data,
      id,
      _originalId: data.id, // Keep original ID in payload
      createdAt: data.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    if (useInMemory) {
      memoryStore[this.collection].push(record);
      return record;
    }

    // Qdrant mode
    const text = textForEmbedding || this._extractText(data);
    const vector = await generateEmbedding(text);
    await qdrantClient.upsert(this.collection, {
      wait: true,
      points: [{ id, vector, payload: record }]
    });
    return record;
  }

  async findById(id) {
    if (useInMemory) {
      return memoryStore[this.collection].find(item => item.id === id) || null;
    }
    
    try {
      const results = await qdrantClient.retrieve(this.collection, { ids: [id], with_payload: true });
      return results.length > 0 ? results[0].payload : null;
    } catch (e) {
      return null;
    }
  }

  async findOne(filter) {
    const results = await this.find(filter, 1);
    return results.length > 0 ? results[0] : null;
  }

  async find(filter = {}, limit = 100) {
    if (useInMemory) {
      let results = memoryStore[this.collection];
      if (Object.keys(filter).length > 0) {
        results = results.filter(item => 
          Object.entries(filter).every(([key, value]) => item[key] === value)
        );
      }
      return results.slice(0, limit);
    }

    // Qdrant mode - handle empty/missing collections
    try {
      const conditions = Object.entries(filter).map(([key, value]) => ({
        key, match: { value }
      }));
      
      const result = await qdrantClient.scroll(this.collection, {
        filter: conditions.length > 0 ? { must: conditions } : undefined,
        limit,
        with_payload: true
      });
      
      return result.points.map(p => p.payload);
    } catch (error) {
      // Return empty array for non-existent collections or index errors
      if (error.message?.includes('Not Found') || 
          error.message?.includes('not found') ||
          error.message?.includes('Bad Request') ||
          error.message?.includes('Index required')) {
        return [];
      }
      throw error;
    }
  }

  async findAll(limit = 1000) {
    return this.find({}, limit);
  }

  async update(id, updateData, newTextForEmbedding = null) {
    if (useInMemory) {
      const index = memoryStore[this.collection].findIndex(item => item.id === id);
      if (index === -1) throw new Error('Record not found');
      
      memoryStore[this.collection][index] = {
        ...memoryStore[this.collection][index],
        ...updateData,
        updatedAt: new Date().toISOString()
      };
      return memoryStore[this.collection][index];
    }

    // Qdrant mode
    const existing = await this.findById(id);
    if (!existing) throw new Error('Record not found');
    
    const merged = { ...existing, ...updateData, updatedAt: new Date().toISOString() };
    const text = newTextForEmbedding || this._extractText(merged);
    const vector = await generateEmbedding(text);
    
    await qdrantClient.upsert(this.collection, {
      wait: true,
      points: [{ id, vector, payload: merged }]
    });
    return merged;
  }

  async delete(id) {
    if (useInMemory) {
      const index = memoryStore[this.collection].findIndex(item => item.id === id);
      if (index !== -1) memoryStore[this.collection].splice(index, 1);
      return true;
    }

    await qdrantClient.delete(this.collection, { wait: true, points: [id] });
    return true;
  }

  async semanticSearch(query, limit = 10, filter = {}) {
    if (useInMemory) {
      let results = await this.find(filter, 1000);
      results = results.map(item => {
        const itemText = [item.title, item.description, item.name, item.category].filter(Boolean).join(' ');
        const score = textSimilarity(query, itemText);
        return { ...item, _score: score };
      });
      return results.filter(r => r._score > 0).sort((a, b) => b._score - a._score).slice(0, limit);
    }

    // Qdrant mode
    const queryVector = await generateEmbedding(query);
    const conditions = Object.entries(filter).map(([key, value]) => ({ key, match: { value } }));
    
    const results = await qdrantClient.search(this.collection, {
      vector: queryVector,
      limit,
      with_payload: true,
      filter: conditions.length > 0 ? { must: conditions } : undefined,
      score_threshold: 0.3
    });
    
    return results.map(r => ({ ...r.payload, _score: r.score }));
  }

  async findSimilar(id, limit = 5) {
    if (useInMemory) {
      const source = await this.findById(id);
      if (!source) return [];
      
      const sourceText = [source.title, source.description, source.category].filter(Boolean).join(' ');
      return memoryStore[this.collection]
        .filter(item => item.id !== id)
        .map(item => {
          const itemText = [item.title, item.description, item.category].filter(Boolean).join(' ');
          return { ...item, _score: textSimilarity(sourceText, itemText) };
        })
        .sort((a, b) => b._score - a._score)
        .slice(0, limit);
    }

    // Qdrant mode
    try {
      const points = await qdrantClient.retrieve(this.collection, { ids: [id], with_vector: true });
      if (points.length === 0) return [];
      
      const results = await qdrantClient.search(this.collection, {
        vector: points[0].vector,
        limit: limit + 1,
        with_payload: true
      });
      
      return results.filter(r => r.id !== id).slice(0, limit).map(r => ({ ...r.payload, _score: r.score }));
    } catch (e) {
      return [];
    }
  }

  async count(filter = {}) {
    return (await this.find(filter)).length;
  }

  async exists(filter) {
    return (await this.findOne(filter)) !== null;
  }
}

// Create repositories
const UserRepository = new UniversalRepository(COLLECTIONS.USERS);
const CampaignRepository = new UniversalRepository(COLLECTIONS.CAMPAIGNS);
const TransactionRepository = new UniversalRepository(COLLECTIONS.TRANSACTIONS);
const RequestRepository = new UniversalRepository(COLLECTIONS.REQUESTS);
const HelperRepository = new UniversalRepository(COLLECTIONS.HELPERS);
const KYCRepository = new UniversalRepository(COLLECTIONS.KYCS);
const ImpactStoryRepository = new UniversalRepository(COLLECTIONS.IMPACT_STORIES);
const BloodRequestRepository = new UniversalRepository(COLLECTIONS.BLOOD_REQUESTS);
const AuditLogRepository = new UniversalRepository(COLLECTIONS.AUDIT_LOGS);
const NotificationRepository = new UniversalRepository(COLLECTIONS.NOTIFICATIONS);
const UserPreferencesRepository = new UniversalRepository(COLLECTIONS.USER_PREFERENCES);

// Get connection status
function isUsingInMemory() {
  return useInMemory;
}

function getQdrantClient() {
  return qdrantClient;
}

module.exports = {
  initializeDatabase,
  isUsingInMemory,
  getQdrantClient,
  generateEmbedding,
  COLLECTIONS,
  VECTOR_SIZE,
  UniversalRepository,
  UserRepository,
  CampaignRepository,
  TransactionRepository,
  RequestRepository,
  HelperRepository,
  KYCRepository,
  ImpactStoryRepository,
  BloodRequestRepository,
  AuditLogRepository,
  NotificationRepository,
  UserPreferencesRepository
};
