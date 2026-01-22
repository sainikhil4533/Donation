import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import SemanticSearch from '../components/SemanticSearch';
import PersonalizedRecommendations from '../components/PersonalizedRecommendations';
import '../styles/universal.css';

const AISearch = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('search');
  const token = localStorage.getItem('token');

  const handleResultSelect = (result) => {
    navigate(`/campaign/${result.campaign.mongoId}`);
  };

  return (
    <div className="ai-search-page">
      {/* Header */}
      <header className="ai-header">
        <div className="header-content">
          <button onClick={() => navigate(-1)} className="back-btn">
            ← Back
          </button>
          <div className="logo">
            🧠 AI-Powered Search
          </div>
          <div className="powered-by">
            Powered by <span className="qdrant-badge">Qdrant</span>
          </div>
        </div>
      </header>

      {/* Tabs */}
      <div className="tab-container">
        <button 
          className={`tab ${activeTab === 'search' ? 'active' : ''}`}
          onClick={() => setActiveTab('search')}
        >
          🔍 Semantic Search
        </button>
        <button 
          className={`tab ${activeTab === 'recommendations' ? 'active' : ''}`}
          onClick={() => setActiveTab('recommendations')}
        >
          ✨ For You
        </button>
      </div>

      {/* Content */}
      <main className="ai-content">
        {activeTab === 'search' && (
          <SemanticSearch onResultSelect={handleResultSelect} />
        )}
        
        {activeTab === 'recommendations' && (
          <PersonalizedRecommendations userId={token ? 'logged-in' : null} />
        )}
      </main>

      {/* Info Section */}
      <section className="ai-info">
        <div className="info-grid">
          <div className="info-card">
            <h3>🎯 Semantic Search</h3>
            <p>
              Unlike traditional keyword search, our AI understands the <strong>meaning</strong> behind your query. 
              Search for "help children get education" and find all relevant campaigns, even if they use different words.
            </p>
          </div>
          <div className="info-card">
            <h3>🧠 Vector Embeddings</h3>
            <p>
              Each campaign is converted into a high-dimensional vector using advanced ML models. 
              Similar campaigns cluster together, enabling powerful similarity matching.
            </p>
          </div>
          <div className="info-card">
            <h3>💾 Persistent Memory</h3>
            <p>
              Your interactions are remembered across sessions. The more you explore, 
              the better our recommendations become - personalized just for you.
            </p>
          </div>
          <div className="info-card">
            <h3>⚡ Qdrant Powered</h3>
            <p>
              Built on Qdrant, a high-performance vector database designed for 
              billion-scale similarity search with sub-millisecond response times.
            </p>
          </div>
        </div>
      </section>

      <style>{`
        .ai-search-page {
          min-height: 100vh;
          background: linear-gradient(180deg, #f8f9ff 0%, #ffffff 100%);
        }

        .ai-header {
          background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
          padding: 1rem 2rem;
          position: sticky;
          top: 0;
          z-index: 100;
        }

        .header-content {
          max-width: 1200px;
          margin: 0 auto;
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .back-btn {
          background: transparent;
          border: 1px solid rgba(255,255,255,0.3);
          color: white;
          padding: 0.5rem 1rem;
          border-radius: 20px;
          cursor: pointer;
          transition: all 0.2s;
        }

        .back-btn:hover {
          background: rgba(255,255,255,0.1);
        }

        .logo {
          font-size: 1.5rem;
          color: white;
          font-weight: 700;
        }

        .powered-by {
          color: rgba(255,255,255,0.7);
          font-size: 0.9rem;
        }

        .qdrant-badge {
          background: linear-gradient(135deg, #dc5f00, #ff8c00);
          color: white;
          padding: 0.25rem 0.75rem;
          border-radius: 20px;
          font-weight: 600;
          margin-left: 0.5rem;
        }

        .tab-container {
          display: flex;
          justify-content: center;
          gap: 1rem;
          padding: 2rem;
          background: white;
          border-bottom: 1px solid #eee;
        }

        .tab {
          padding: 0.75rem 2rem;
          border: 2px solid #e0e0e0;
          background: white;
          border-radius: 30px;
          cursor: pointer;
          font-size: 1rem;
          font-weight: 500;
          transition: all 0.2s;
        }

        .tab:hover {
          border-color: #6c5ce7;
          color: #6c5ce7;
        }

        .tab.active {
          background: linear-gradient(135deg, #6c5ce7, #a29bfe);
          color: white;
          border-color: #6c5ce7;
        }

        .ai-content {
          max-width: 1400px;
          margin: 0 auto;
          min-height: 60vh;
        }

        .ai-info {
          background: #1a1a2e;
          padding: 4rem 2rem;
          margin-top: 2rem;
        }

        .info-grid {
          max-width: 1200px;
          margin: 0 auto;
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
          gap: 2rem;
        }

        .info-card {
          background: rgba(255,255,255,0.05);
          padding: 1.5rem;
          border-radius: 16px;
          border: 1px solid rgba(255,255,255,0.1);
        }

        .info-card h3 {
          color: white;
          font-size: 1.2rem;
          margin-bottom: 0.75rem;
        }

        .info-card p {
          color: rgba(255,255,255,0.7);
          line-height: 1.6;
          font-size: 0.95rem;
        }

        .info-card strong {
          color: #a29bfe;
        }

        @media (max-width: 768px) {
          .header-content {
            flex-direction: column;
            gap: 1rem;
          }

          .tab-container {
            flex-direction: column;
            padding: 1rem;
          }

          .tab {
            width: 100%;
            text-align: center;
          }
        }
      `}</style>
    </div>
  );
};

export default AISearch;
