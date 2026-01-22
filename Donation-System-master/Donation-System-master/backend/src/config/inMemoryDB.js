/**
 * In-Memory Database for Testing
 * This is a fallback when Qdrant is not available
 * Provides same interface as Qdrant for testing routes
 */

const { v4: uuidv4 } = require('uuid');
const bcrypt = require('bcrypt');

// In-memory storage
const collections = {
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

// Demo users (pre-seeded)
const demoPassword = '$2b$10$XvJKPLSXZEDVJSPxJ7XT8uYz0Y6c0YqVzJaQHVF3HVm1o0gxh2P6K'; // "demo123"

const seedDemoData = async () => {
  // Clear existing data
  Object.keys(collections).forEach(key => collections[key] = []);

  // Seed users
  collections.users = [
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
  collections.campaigns = [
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
      imageUrl: 'https://images.unsplash.com/photo-1538108149393-fbbd81895907?w=800',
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
      imageUrl: 'https://images.unsplash.com/photo-1544027993-37dbfe43562a?w=800',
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
      imageUrl: 'https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?w=800',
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
      imageUrl: 'https://images.unsplash.com/photo-1601758228041-f3b2795255f1?w=800',
      createdAt: new Date().toISOString()
    }
  ];

  // Seed transactions
  collections.transactions = [
    {
      id: 'tx-001',
      campaignId: 'campaign-001',
      donorId: 'donor-001',
      amount: 500,
      status: 'completed',
      createdAt: new Date().toISOString()
    },
    {
      id: 'tx-002',
      campaignId: 'campaign-002',
      donorId: 'donor-001',
      amount: 1000,
      status: 'completed',
      createdAt: new Date().toISOString()
    }
  ];

  console.log('✅ Demo data seeded: 4 users, 5 campaigns, 2 transactions');
};

// Simple text similarity (Jaccard-like for demo)
function textSimilarity(text1, text2) {
  const words1 = text1.toLowerCase().split(/\s+/);
  const words2 = text2.toLowerCase().split(/\s+/);
  const set1 = new Set(words1);
  const set2 = new Set(words2);
  const intersection = [...set1].filter(x => set2.has(x)).length;
  const union = new Set([...set1, ...set2]).size;
  return union > 0 ? intersection / union : 0;
}

// In-Memory Repository
class InMemoryRepository {
  constructor(collectionName) {
    this.collection = collectionName;
  }

  async create(data, textForEmbedding = null) {
    const id = data.id || uuidv4();
    const record = {
      ...data,
      id,
      createdAt: data.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    collections[this.collection].push(record);
    return record;
  }

  async findById(id) {
    return collections[this.collection].find(item => item.id === id) || null;
  }

  async findOne(filter) {
    return collections[this.collection].find(item => {
      return Object.entries(filter).every(([key, value]) => item[key] === value);
    }) || null;
  }

  async find(filter = {}, limit = 100) {
    let results = collections[this.collection];
    
    if (Object.keys(filter).length > 0) {
      results = results.filter(item => {
        return Object.entries(filter).every(([key, value]) => item[key] === value);
      });
    }
    
    return results.slice(0, limit);
  }

  async findAll(limit = 1000) {
    return collections[this.collection].slice(0, limit);
  }

  async update(id, updateData, newTextForEmbedding = null) {
    const index = collections[this.collection].findIndex(item => item.id === id);
    if (index === -1) throw new Error('Record not found');
    
    collections[this.collection][index] = {
      ...collections[this.collection][index],
      ...updateData,
      updatedAt: new Date().toISOString()
    };
    
    return collections[this.collection][index];
  }

  async delete(id) {
    const index = collections[this.collection].findIndex(item => item.id === id);
    if (index !== -1) {
      collections[this.collection].splice(index, 1);
    }
    return true;
  }

  async semanticSearch(query, limit = 10, filter = {}) {
    let results = await this.find(filter, 1000);
    
    // Simple keyword matching for demo
    results = results.map(item => {
      const itemText = [
        item.title || '',
        item.description || '',
        item.name || '',
        item.category || ''
      ].join(' ');
      
      const score = textSimilarity(query, itemText);
      return { ...item, _score: score };
    });
    
    // Sort by score and return top results
    return results
      .filter(r => r._score > 0)
      .sort((a, b) => b._score - a._score)
      .slice(0, limit);
  }

  async findSimilar(id, limit = 5) {
    const source = await this.findById(id);
    if (!source) return [];
    
    const sourceText = [
      source.title || '',
      source.description || '',
      source.category || ''
    ].join(' ');
    
    const results = collections[this.collection]
      .filter(item => item.id !== id)
      .map(item => {
        const itemText = [
          item.title || '',
          item.description || '',
          item.category || ''
        ].join(' ');
        return { ...item, _score: textSimilarity(sourceText, itemText) };
      })
      .sort((a, b) => b._score - a._score)
      .slice(0, limit);
    
    return results;
  }

  async count(filter = {}) {
    return (await this.find(filter)).length;
  }

  async exists(filter) {
    return (await this.findOne(filter)) !== null;
  }
}

// Create repositories
const UserRepository = new InMemoryRepository('users');
const CampaignRepository = new InMemoryRepository('campaigns');
const TransactionRepository = new InMemoryRepository('transactions');
const RequestRepository = new InMemoryRepository('requests');
const HelperRepository = new InMemoryRepository('helpers');
const KYCRepository = new InMemoryRepository('kyc');
const ImpactStoryRepository = new InMemoryRepository('impact_stories');
const BloodRequestRepository = new InMemoryRepository('blood_requests');
const AuditLogRepository = new InMemoryRepository('audit_logs');
const NotificationRepository = new InMemoryRepository('notifications');
const UserPreferencesRepository = new InMemoryRepository('user_preferences');

module.exports = {
  collections,
  seedDemoData,
  InMemoryRepository,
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
  UserPreferencesRepository,
  COLLECTIONS: {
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
  }
};
