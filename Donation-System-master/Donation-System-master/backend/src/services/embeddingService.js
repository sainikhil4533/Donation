// Embedding Service using Transformers.js (Local - No API Key Required)
const { pipeline } = require('@xenova/transformers');

let embeddingPipeline = null;

// Initialize the embedding model (lazy loading)
async function getEmbeddingPipeline() {
  if (!embeddingPipeline) {
    console.log('🔄 Loading embedding model (first time may take a minute)...');
    embeddingPipeline = await pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2');
    console.log('✅ Embedding model loaded successfully');
  }
  return embeddingPipeline;
}

/**
 * Generate embeddings for text
 * @param {string} text - Text to embed
 * @returns {Promise<number[]>} - Vector embedding (384 dimensions)
 */
async function generateEmbedding(text) {
  try {
    const extractor = await getEmbeddingPipeline();
    
    // Clean and truncate text (model has token limit)
    const cleanedText = text.replace(/\s+/g, ' ').trim().slice(0, 512);
    
    const output = await extractor(cleanedText, { 
      pooling: 'mean', 
      normalize: true 
    });
    
    // Convert to regular array
    return Array.from(output.data);
  } catch (error) {
    console.error('❌ Embedding generation error:', error.message);
    throw error;
  }
}

/**
 * Generate embeddings for multiple texts (batch)
 * @param {string[]} texts - Array of texts to embed
 * @returns {Promise<number[][]>} - Array of vector embeddings
 */
async function generateBatchEmbeddings(texts) {
  const embeddings = [];
  for (const text of texts) {
    const embedding = await generateEmbedding(text);
    embeddings.push(embedding);
  }
  return embeddings;
}

/**
 * Create a rich text representation of a campaign for embedding
 * @param {Object} campaign - Campaign object
 * @returns {string} - Text representation for embedding
 */
function campaignToText(campaign) {
  const parts = [
    campaign.title || '',
    campaign.description || '',
    campaign.category ? `Category: ${campaign.category}` : '',
    campaign.organizationName ? `Organization: ${campaign.organizationName}` : '',
    campaign.location?.address ? `Location: ${campaign.location.address}` : ''
  ];
  
  return parts.filter(Boolean).join('. ');
}

module.exports = {
  generateEmbedding,
  generateBatchEmbeddings,
  campaignToText,
  getEmbeddingPipeline
};
