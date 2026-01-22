// Qdrant Data Repository - Generic CRUD operations for all collections
const { qdrantClient, COLLECTIONS, VECTOR_SIZE } = require('../config/qdrantDB');
const { generateEmbedding } = require('../services/embeddingService');
const { v4: uuidv4 } = require('uuid');

class QdrantRepository {
  constructor(collectionName) {
    this.collection = collectionName;
  }

  /**
   * Create a new record with vector embedding
   * @param {Object} data - The data to store
   * @param {string} textForEmbedding - Text to generate embedding from
   */
  async create(data, textForEmbedding = null) {
    const id = data.id || uuidv4();
    const text = textForEmbedding || this._extractTextForEmbedding(data);
    const vector = await generateEmbedding(text);

    await qdrantClient.upsert(this.collection, {
      wait: true,
      points: [{
        id: id,
        vector: vector,
        payload: {
          ...data,
          id: id,
          createdAt: data.createdAt || new Date().toISOString(),
          updatedAt: new Date().toISOString()
        }
      }]
    });

    return { id, ...data, createdAt: new Date().toISOString() };
  }

  /**
   * Find by ID
   */
  async findById(id) {
    try {
      const results = await qdrantClient.retrieve(this.collection, {
        ids: [id],
        with_payload: true
      });
      return results.length > 0 ? results[0].payload : null;
    } catch (error) {
      return null;
    }
  }

  /**
   * Find one by field value
   */
  async findOne(filter) {
    const results = await this.find(filter, 1);
    return results.length > 0 ? results[0] : null;
  }

  /**
   * Find multiple records by filter
   */
  async find(filter = {}, limit = 100, offset = 0) {
    const filterConditions = this._buildFilter(filter);
    
    const scrollResult = await qdrantClient.scroll(this.collection, {
      filter: filterConditions.length > 0 ? { must: filterConditions } : undefined,
      limit: limit,
      offset: offset,
      with_payload: true
    });

    return scrollResult.points.map(p => p.payload);
  }

  /**
   * Find all records
   */
  async findAll(limit = 1000) {
    return this.find({}, limit);
  }

  /**
   * Update a record
   */
  async update(id, updateData, newTextForEmbedding = null) {
    const existing = await this.findById(id);
    if (!existing) {
      throw new Error('Record not found');
    }

    const merged = { ...existing, ...updateData, updatedAt: new Date().toISOString() };
    
    // Regenerate embedding if text content changed
    const text = newTextForEmbedding || this._extractTextForEmbedding(merged);
    const vector = await generateEmbedding(text);

    await qdrantClient.upsert(this.collection, {
      wait: true,
      points: [{
        id: id,
        vector: vector,
        payload: merged
      }]
    });

    return merged;
  }

  /**
   * Delete a record
   */
  async delete(id) {
    await qdrantClient.delete(this.collection, {
      wait: true,
      points: [id]
    });
    return true;
  }

  /**
   * Semantic search
   */
  async semanticSearch(query, limit = 10, filter = {}) {
    const queryVector = await generateEmbedding(query);
    const filterConditions = this._buildFilter(filter);

    const results = await qdrantClient.search(this.collection, {
      vector: queryVector,
      limit: limit,
      with_payload: true,
      filter: filterConditions.length > 0 ? { must: filterConditions } : undefined,
      score_threshold: 0.3
    });

    return results.map(r => ({
      ...r.payload,
      _score: r.score
    }));
  }

  /**
   * Find similar records
   */
  async findSimilar(id, limit = 5) {
    try {
      const points = await qdrantClient.retrieve(this.collection, {
        ids: [id],
        with_vector: true
      });

      if (points.length === 0) return [];

      const results = await qdrantClient.search(this.collection, {
        vector: points[0].vector,
        limit: limit + 1,
        with_payload: true
      });

      return results
        .filter(r => r.id !== id)
        .slice(0, limit)
        .map(r => ({ ...r.payload, _score: r.score }));
    } catch (error) {
      return [];
    }
  }

  /**
   * Count records
   */
  async count(filter = {}) {
    const results = await this.find(filter, 10000);
    return results.length;
  }

  /**
   * Check if exists
   */
  async exists(filter) {
    const result = await this.findOne(filter);
    return result !== null;
  }

  // Helper: Build Qdrant filter from object
  _buildFilter(filter) {
    const conditions = [];
    
    for (const [key, value] of Object.entries(filter)) {
      if (value !== undefined && value !== null) {
        if (typeof value === 'object' && value.$in) {
          // Handle $in operator
          conditions.push({
            key: key,
            match: { any: value.$in }
          });
        } else if (typeof value === 'object' && value.$gte !== undefined) {
          // Handle range queries
          conditions.push({
            key: key,
            range: { gte: value.$gte, lte: value.$lte || null }
          });
        } else {
          conditions.push({
            key: key,
            match: { value: value }
          });
        }
      }
    }
    
    return conditions;
  }

  // Helper: Extract text for embedding from data
  _extractTextForEmbedding(data) {
    const textFields = ['name', 'email', 'title', 'description', 'category', 
                        'message', 'content', 'profession', 'address'];
    const parts = [];
    
    for (const field of textFields) {
      if (data[field] && typeof data[field] === 'string') {
        parts.push(data[field]);
      }
    }
    
    return parts.join(' ') || 'default';
  }
}

// Pre-configured repositories for each collection
const UserRepository = new QdrantRepository(COLLECTIONS.USERS);
const CampaignRepository = new QdrantRepository(COLLECTIONS.CAMPAIGNS);
const TransactionRepository = new QdrantRepository(COLLECTIONS.TRANSACTIONS);
const RequestRepository = new QdrantRepository(COLLECTIONS.REQUESTS);
const HelperRepository = new QdrantRepository(COLLECTIONS.HELPERS);
const KYCRepository = new QdrantRepository(COLLECTIONS.KYC);
const ImpactStoryRepository = new QdrantRepository(COLLECTIONS.IMPACT_STORIES);
const BloodRequestRepository = new QdrantRepository(COLLECTIONS.BLOOD_REQUESTS);
const AuditLogRepository = new QdrantRepository(COLLECTIONS.AUDIT_LOGS);
const NotificationRepository = new QdrantRepository(COLLECTIONS.NOTIFICATIONS);
const UserPreferencesRepository = new QdrantRepository(COLLECTIONS.USER_PREFERENCES);

module.exports = {
  QdrantRepository,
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
  COLLECTIONS
};
