# 🧠 AI-Powered Donation Platform with Qdrant Vector Database

## 🏆 Hackathon Project: Qdrant Vector Database Integration

This project demonstrates a complete donation platform rebuilt with **Qdrant Vector Database** as the ONLY database - no MongoDB, no SQL - 100% vector-based storage with AI-powered features.

## ✨ Key Features Implemented

### 1. **Semantic Search (RAG-Ready)**
- Natural language search: "help children in rural areas" finds all relevant campaigns
- Vector similarity scoring with relevance percentages
- Filter by category, status, amount range

### 2. **Personalized Recommendations**
- User preference learning from interactions (views, donations, shares)
- Real-time recommendation updates based on user behavior
- Fallback to trending campaigns for new users

### 3. **Similar Campaigns Discovery**
- Find campaigns similar to any given campaign
- Uses vector cosine similarity
- Great for campaign discovery

### 4. **Multi-modal Search**
- Combined text + image search capability
- Extensible to CLIP embeddings for true multimodal

### 5. **All Data in Vectors**
- Users, Campaigns, Transactions, Requests - ALL stored as vectors
- Generic CRUD repository pattern for any data type
- Semantic search across all collections

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     Frontend (React)                         │
│  ┌─────────────┐  ┌──────────────┐  ┌────────────────────┐  │
│  │ AI Search   │  │ Similar      │  │ Personalized       │  │
│  │ Component   │  │ Campaigns    │  │ Recommendations    │  │
│  └─────────────┘  └──────────────┘  └────────────────────┘  │
└───────────────────────────┬─────────────────────────────────┘
                            │ REST API
┌───────────────────────────▼─────────────────────────────────┐
│                     Backend (Node.js)                        │
│  ┌─────────────────────────────────────────────────────┐    │
│  │              Qdrant Repository Pattern              │    │
│  │   UserRepository  CampaignRepository  etc.          │    │
│  └───────────────────────────┬─────────────────────────┘    │
│  ┌───────────────────────────▼─────────────────────────┐    │
│  │           Embedding Service (Transformers.js)       │    │
│  │           Model: all-MiniLM-L6-v2 (384 dims)        │    │
│  └───────────────────────────┬─────────────────────────┘    │
└───────────────────────────────┬─────────────────────────────┘
                                │
┌───────────────────────────────▼─────────────────────────────┐
│                    Qdrant Vector Database                    │
│  ┌────────────┐ ┌────────────┐ ┌────────────┐              │
│  │   users    │ │ campaigns  │ │transactions│  ...more     │
│  │ (vectors)  │ │ (vectors)  │ │ (vectors)  │              │
│  └────────────┘ └────────────┘ └────────────┘              │
└─────────────────────────────────────────────────────────────┘
```

## 📁 Project Structure

```
backend/
├── src/
│   ├── config/
│   │   └── qdrantDB.js          # Qdrant connection & collections
│   ├── repositories/
│   │   └── qdrantRepository.js  # Generic CRUD for all collections
│   ├── services/
│   │   └── embeddingService.js  # Local text embeddings
│   ├── controllers/
│   │   └── vectorController.js  # Vector search endpoints
│   └── routes/
│       └── vectorRoutes.js      # API routes
frontend/
├── src/
│   ├── api/
│   │   └── vectorApi.js         # API client
│   ├── components/
│   │   ├── SemanticSearch.jsx
│   │   ├── SimilarCampaigns.jsx
│   │   └── PersonalizedRecommendations.jsx
│   └── pages/
│       └── AISearch.jsx         # AI Search page
```

## 🚀 Quick Start

### 1. Start Qdrant
```bash
# Option A: Docker (Local)
docker run -p 6333:6333 qdrant/qdrant

# Option B: Qdrant Cloud (Free tier)
# Sign up at https://cloud.qdrant.io
# Get your URL and API key
```

### 2. Configure Backend
```bash
cd backend
cp .env.example .env  # Configure QDRANT_URL and QDRANT_API_KEY
npm install
```

### 3. Seed Sample Data
```bash
npm run seed:qdrant
```

### 4. Start Servers
```bash
# Terminal 1: Backend
cd backend && npm run dev

# Terminal 2: Frontend  
cd frontend && npm run dev
```

### 5. Try AI Search
Visit `http://localhost:5174/ai-search` and try:
- "help children with education"
- "medical emergency fund"
- "animal rescue shelter"

## 🔌 API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/vector/search` | POST | Semantic search campaigns |
| `/api/vector/similar/:id` | GET | Find similar campaigns |
| `/api/vector/recommendations` | GET | Personalized recommendations |
| `/api/vector/preference` | POST | Track user interaction |
| `/api/vector/multimodal-search` | POST | Text + Image search |
| `/api/vector/health` | GET | Database health status |

## 🎯 Hackathon Criteria Met

✅ **Qdrant Integration** - Complete vector database setup  
✅ **Semantic Search** - Natural language campaign discovery  
✅ **Multimodal Retrieval** - Text + image search capability  
✅ **Persistent Memory** - User preferences stored as vectors  
✅ **RAG Ready** - Context-aware search infrastructure  
✅ **Local Embeddings** - No external API costs (Transformers.js)  

## 📊 Collections in Qdrant

| Collection | Purpose | Vector Dimensions |
|------------|---------|-------------------|
| users | User profiles & preferences | 384 |
| campaigns | Donation campaigns | 384 |
| transactions | Donation records | 384 |
| requests | Help requests | 384 |
| user_preferences | Interaction history | 384 |
| impact_stories | Success stories | 384 |
| ... | All data vectorized | 384 |

## 🔧 Tech Stack

- **Database**: Qdrant Vector Database (Cloud/Local)
- **Embeddings**: Transformers.js with all-MiniLM-L6-v2
- **Backend**: Node.js + Express.js
- **Frontend**: React + Vite
- **Vector Size**: 384 dimensions

## 📄 License

MIT License

---

Built with ❤️ for the Qdrant Hackathon
