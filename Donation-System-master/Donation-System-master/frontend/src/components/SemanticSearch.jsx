import React, { useState, useCallback } from 'react';
import { semanticSearch, trackInteraction } from '../api/vectorApi';

const SemanticSearch = ({ onResultSelect }) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [searched, setSearched] = useState(false);

  const handleSearch = useCallback(async (e) => {
    e?.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    setError(null);
    setSearched(true);

    try {
      const response = await semanticSearch(query, 10);
      setResults(response.results || []);
    } catch (err) {
      setError('Search failed. Please try again.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [query]);

  const handleResultClick = async (result) => {
    // Track interaction for personalization
    try {
      await trackInteraction(result.campaign.mongoId, 'view');
    } catch (e) {
      // Silently fail - not critical
    }
    
    if (onResultSelect) {
      onResultSelect(result);
    }
  };

  const exampleQueries = [
    "Help children in need",
    "Medical emergency support",
    "Education for underprivileged",
    "Food and hunger relief",
    "Environmental conservation"
  ];

  return (
    <div className="semantic-search-container">
      <div className="search-header">
        <h2>🔍 AI-Powered Campaign Search</h2>
        <p>Find campaigns using natural language - powered by Qdrant Vector Search</p>
      </div>

      <form onSubmit={handleSearch} className="search-form">
        <div className="search-input-wrapper">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Describe the cause you want to support..."
            className="search-input"
          />
          <button 
            type="submit" 
            disabled={loading || !query.trim()}
            className="search-button"
          >
            {loading ? (
              <span className="loading-spinner">⏳</span>
            ) : (
              <span>Search</span>
            )}
          </button>
        </div>
      </form>

      {/* Example queries */}
      {!searched && (
        <div className="example-queries">
          <p>Try searching for:</p>
          <div className="query-tags">
            {exampleQueries.map((eq, idx) => (
              <button
                key={idx}
                onClick={() => {
                  setQuery(eq);
                  setTimeout(() => handleSearch(), 100);
                }}
                className="query-tag"
              >
                {eq}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Error message */}
      {error && (
        <div className="search-error">
          ❌ {error}
        </div>
      )}

      {/* Results */}
      {searched && !loading && (
        <div className="search-results">
          <div className="results-header">
            <h3>
              {results.length > 0 
                ? `Found ${results.length} matching campaigns`
                : 'No campaigns found'
              }
            </h3>
            {results.length > 0 && (
              <span className="relevance-note">Sorted by relevance</span>
            )}
          </div>

          <div className="results-grid">
            {results.map((result, idx) => (
              <div 
                key={result.id || idx}
                className="result-card"
                onClick={() => handleResultClick(result)}
              >
                <div className="result-score">
                  <span className="score-badge">
                    {Math.round(result.score * 100)}% match
                  </span>
                </div>
                
                <h4 className="result-title">{result.campaign.title}</h4>
                
                <p className="result-description">
                  {result.campaign.description?.slice(0, 150)}
                  {result.campaign.description?.length > 150 ? '...' : ''}
                </p>
                
                <div className="result-meta">
                  {result.campaign.category && (
                    <span className="meta-tag category">
                      📁 {result.campaign.category}
                    </span>
                  )}
                  {result.campaign.verified && (
                    <span className="meta-tag verified">
                      ✓ Verified
                    </span>
                  )}
                  {result.campaign.organizationName && (
                    <span className="meta-tag org">
                      🏢 {result.campaign.organizationName}
                    </span>
                  )}
                </div>

                <div className="result-progress">
                  <div className="progress-bar">
                    <div 
                      className="progress-fill"
                      style={{ 
                        width: `${Math.min(100, (result.campaign.raised / result.campaign.goal) * 100)}%` 
                      }}
                    />
                  </div>
                  <div className="progress-text">
                    <span>₹{result.campaign.raised?.toLocaleString() || 0}</span>
                    <span>of ₹{result.campaign.goal?.toLocaleString() || 0}</span>
                  </div>
                </div>

                <button className="view-campaign-btn">
                  View Campaign →
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <style>{`
        .semantic-search-container {
          max-width: 1200px;
          margin: 0 auto;
          padding: 2rem;
        }

        .search-header {
          text-align: center;
          margin-bottom: 2rem;
        }

        .search-header h2 {
          font-size: 2rem;
          color: #1a1a2e;
          margin-bottom: 0.5rem;
        }

        .search-header p {
          color: #666;
          font-size: 1rem;
        }

        .search-form {
          margin-bottom: 1.5rem;
        }

        .search-input-wrapper {
          display: flex;
          gap: 0.5rem;
          max-width: 700px;
          margin: 0 auto;
        }

        .search-input {
          flex: 1;
          padding: 1rem 1.5rem;
          font-size: 1.1rem;
          border: 2px solid #e0e0e0;
          border-radius: 50px;
          outline: none;
          transition: border-color 0.3s;
        }

        .search-input:focus {
          border-color: #6c5ce7;
        }

        .search-button {
          padding: 1rem 2rem;
          font-size: 1rem;
          background: linear-gradient(135deg, #6c5ce7, #a29bfe);
          color: white;
          border: none;
          border-radius: 50px;
          cursor: pointer;
          transition: transform 0.2s, box-shadow 0.2s;
        }

        .search-button:hover:not(:disabled) {
          transform: translateY(-2px);
          box-shadow: 0 4px 15px rgba(108, 92, 231, 0.4);
        }

        .search-button:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .example-queries {
          text-align: center;
          margin: 2rem 0;
        }

        .example-queries p {
          color: #888;
          margin-bottom: 1rem;
        }

        .query-tags {
          display: flex;
          flex-wrap: wrap;
          justify-content: center;
          gap: 0.5rem;
        }

        .query-tag {
          padding: 0.5rem 1rem;
          background: #f0f0f0;
          border: 1px solid #ddd;
          border-radius: 20px;
          cursor: pointer;
          transition: all 0.2s;
          font-size: 0.9rem;
        }

        .query-tag:hover {
          background: #6c5ce7;
          color: white;
          border-color: #6c5ce7;
        }

        .search-error {
          text-align: center;
          padding: 1rem;
          background: #ffe6e6;
          color: #d63031;
          border-radius: 8px;
          margin: 1rem 0;
        }

        .search-results {
          margin-top: 2rem;
        }

        .results-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 1.5rem;
          padding-bottom: 1rem;
          border-bottom: 1px solid #eee;
        }

        .results-header h3 {
          color: #1a1a2e;
          font-size: 1.3rem;
        }

        .relevance-note {
          color: #888;
          font-size: 0.9rem;
        }

        .results-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(350px, 1fr));
          gap: 1.5rem;
        }

        .result-card {
          background: white;
          border-radius: 16px;
          padding: 1.5rem;
          box-shadow: 0 4px 20px rgba(0,0,0,0.08);
          cursor: pointer;
          transition: transform 0.2s, box-shadow 0.2s;
          border: 1px solid #f0f0f0;
        }

        .result-card:hover {
          transform: translateY(-4px);
          box-shadow: 0 8px 30px rgba(0,0,0,0.12);
        }

        .result-score {
          margin-bottom: 0.75rem;
        }

        .score-badge {
          display: inline-block;
          padding: 0.25rem 0.75rem;
          background: linear-gradient(135deg, #00b894, #00cec9);
          color: white;
          border-radius: 20px;
          font-size: 0.8rem;
          font-weight: 600;
        }

        .result-title {
          font-size: 1.2rem;
          color: #1a1a2e;
          margin-bottom: 0.5rem;
          line-height: 1.3;
        }

        .result-description {
          color: #666;
          font-size: 0.95rem;
          line-height: 1.5;
          margin-bottom: 1rem;
        }

        .result-meta {
          display: flex;
          flex-wrap: wrap;
          gap: 0.5rem;
          margin-bottom: 1rem;
        }

        .meta-tag {
          padding: 0.25rem 0.5rem;
          background: #f5f5f5;
          border-radius: 4px;
          font-size: 0.8rem;
          color: #555;
        }

        .meta-tag.verified {
          background: #d4edda;
          color: #155724;
        }

        .result-progress {
          margin-bottom: 1rem;
        }

        .progress-bar {
          height: 8px;
          background: #e9ecef;
          border-radius: 4px;
          overflow: hidden;
        }

        .progress-fill {
          height: 100%;
          background: linear-gradient(90deg, #6c5ce7, #a29bfe);
          border-radius: 4px;
          transition: width 0.3s;
        }

        .progress-text {
          display: flex;
          justify-content: space-between;
          margin-top: 0.5rem;
          font-size: 0.85rem;
          color: #666;
        }

        .view-campaign-btn {
          width: 100%;
          padding: 0.75rem;
          background: #1a1a2e;
          color: white;
          border: none;
          border-radius: 8px;
          cursor: pointer;
          font-weight: 500;
          transition: background 0.2s;
        }

        .view-campaign-btn:hover {
          background: #2d2d44;
        }

        .loading-spinner {
          animation: spin 1s linear infinite;
        }

        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }

        @media (max-width: 768px) {
          .semantic-search-container {
            padding: 1rem;
          }

          .search-input-wrapper {
            flex-direction: column;
          }

          .results-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </div>
  );
};

export default SemanticSearch;
