import React, { useState, useEffect } from 'react';
import { getRecommendations, trackInteraction } from '../api/vectorApi';

const PersonalizedRecommendations = ({ userId }) => {
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchRecommendations = async () => {
      setLoading(true);
      try {
        const response = await getRecommendations(8);
        setRecommendations(response.recommendations || []);
      } catch (err) {
        console.error('Failed to fetch recommendations:', err);
        setError('Could not load recommendations');
      } finally {
        setLoading(false);
      }
    };

    fetchRecommendations();
  }, [userId]);

  const handleCampaignClick = async (campaign) => {
    try {
      await trackInteraction(campaign.mongoId, 'view');
    } catch (e) {
      // Silent fail
    }
    window.location.href = `/campaign/${campaign.mongoId}`;
  };

  if (loading) {
    return (
      <div className="recommendations-loading">
        <div className="loading-animation">
          <span>🤖</span>
          <p>AI is finding campaigns for you...</p>
        </div>
      </div>
    );
  }

  if (error || recommendations.length === 0) {
    return null;
  }

  return (
    <div className="recommendations-section">
      <div className="recommendations-header">
        <div className="header-content">
          <h2>✨ Recommended For You</h2>
          <p>Personalized suggestions based on your interests and activity</p>
        </div>
        <div className="ai-badge">
          <span>🧠</span> AI Powered by Qdrant
        </div>
      </div>

      <div className="recommendations-carousel">
        {recommendations.map((item, idx) => (
          <div 
            key={item.id || idx} 
            className="recommendation-card"
            onClick={() => handleCampaignClick(item.campaign)}
          >
            {item.campaign.proofImages?.[0] ? (
              <div className="card-image">
                <img src={item.campaign.proofImages[0]} alt={item.campaign.title} />
                <div className="image-overlay">
                  <span className="match-score">
                    {Math.round(item.score * 100)}% match
                  </span>
                </div>
              </div>
            ) : (
              <div className="card-image placeholder">
                <span>🎗️</span>
              </div>
            )}

            <div className="card-body">
              <div className="card-category">
                {item.campaign.category || 'General'}
              </div>
              
              <h3 className="card-title">{item.campaign.title}</h3>
              
              <p className="card-description">
                {item.campaign.description?.slice(0, 100)}...
              </p>

              {item.campaign.organizationName && (
                <div className="card-org">
                  🏢 {item.campaign.organizationName}
                </div>
              )}

              <div className="card-progress">
                <div className="progress-info">
                  <span className="raised">₹{item.campaign.raised?.toLocaleString() || 0}</span>
                  <span className="goal">of ₹{item.campaign.goal?.toLocaleString() || 0}</span>
                </div>
                <div className="progress-bar">
                  <div 
                    className="progress-fill"
                    style={{ 
                      width: `${Math.min(100, (item.campaign.raised / item.campaign.goal) * 100 || 0)}%` 
                    }}
                  />
                </div>
              </div>

              <div className="card-footer">
                {item.campaign.verified && (
                  <span className="verified-badge">✓ Verified</span>
                )}
                <button className="donate-btn">Donate Now</button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <style>{`
        .recommendations-section {
          padding: 3rem 2rem;
          background: linear-gradient(180deg, #ffffff 0%, #f8f9ff 100%);
        }

        .recommendations-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 2rem;
          flex-wrap: wrap;
          gap: 1rem;
        }

        .header-content h2 {
          font-size: 1.8rem;
          color: #1a1a2e;
          margin-bottom: 0.25rem;
        }

        .header-content p {
          color: #666;
          font-size: 0.95rem;
        }

        .ai-badge {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          padding: 0.5rem 1rem;
          background: linear-gradient(135deg, #6c5ce7, #a29bfe);
          color: white;
          border-radius: 20px;
          font-size: 0.85rem;
          font-weight: 500;
        }

        .recommendations-carousel {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
          gap: 1.5rem;
        }

        .recommendation-card {
          background: white;
          border-radius: 20px;
          overflow: hidden;
          box-shadow: 0 4px 20px rgba(0,0,0,0.08);
          cursor: pointer;
          transition: all 0.3s ease;
          border: 1px solid #f0f0f0;
        }

        .recommendation-card:hover {
          transform: translateY(-8px);
          box-shadow: 0 12px 40px rgba(0,0,0,0.15);
        }

        .card-image {
          height: 180px;
          position: relative;
          overflow: hidden;
        }

        .card-image img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          transition: transform 0.3s;
        }

        .recommendation-card:hover .card-image img {
          transform: scale(1.05);
        }

        .card-image.placeholder {
          display: flex;
          align-items: center;
          justify-content: center;
          background: linear-gradient(135deg, #6c5ce7, #a29bfe);
          font-size: 4rem;
        }

        .image-overlay {
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: linear-gradient(180deg, transparent 50%, rgba(0,0,0,0.7) 100%);
        }

        .match-score {
          position: absolute;
          bottom: 10px;
          left: 10px;
          background: rgba(255,255,255,0.95);
          color: #6c5ce7;
          padding: 0.25rem 0.75rem;
          border-radius: 20px;
          font-size: 0.75rem;
          font-weight: 700;
        }

        .card-body {
          padding: 1.25rem;
        }

        .card-category {
          display: inline-block;
          padding: 0.25rem 0.75rem;
          background: #f0f0f0;
          border-radius: 20px;
          font-size: 0.75rem;
          color: #666;
          margin-bottom: 0.75rem;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }

        .card-title {
          font-size: 1.1rem;
          color: #1a1a2e;
          margin-bottom: 0.5rem;
          line-height: 1.3;
          font-weight: 600;
        }

        .card-description {
          font-size: 0.9rem;
          color: #666;
          line-height: 1.5;
          margin-bottom: 0.75rem;
        }

        .card-org {
          font-size: 0.8rem;
          color: #888;
          margin-bottom: 1rem;
        }

        .card-progress {
          margin-bottom: 1rem;
        }

        .progress-info {
          display: flex;
          justify-content: space-between;
          margin-bottom: 0.5rem;
          font-size: 0.85rem;
        }

        .progress-info .raised {
          color: #00b894;
          font-weight: 700;
        }

        .progress-info .goal {
          color: #888;
        }

        .progress-bar {
          height: 6px;
          background: #e9ecef;
          border-radius: 3px;
          overflow: hidden;
        }

        .progress-fill {
          height: 100%;
          background: linear-gradient(90deg, #00b894, #00cec9);
          border-radius: 3px;
        }

        .card-footer {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .verified-badge {
          font-size: 0.8rem;
          color: #00b894;
          font-weight: 600;
        }

        .donate-btn {
          padding: 0.6rem 1.25rem;
          background: linear-gradient(135deg, #6c5ce7, #a29bfe);
          color: white;
          border: none;
          border-radius: 25px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s;
          font-size: 0.85rem;
        }

        .donate-btn:hover {
          transform: scale(1.05);
          box-shadow: 0 4px 15px rgba(108, 92, 231, 0.4);
        }

        .recommendations-loading {
          text-align: center;
          padding: 4rem 2rem;
        }

        .loading-animation {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 1rem;
        }

        .loading-animation span {
          font-size: 3rem;
          animation: bounce 1s infinite;
        }

        .loading-animation p {
          color: #666;
          font-size: 1.1rem;
        }

        @keyframes bounce {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-10px); }
        }

        @media (max-width: 768px) {
          .recommendations-section {
            padding: 2rem 1rem;
          }

          .recommendations-header {
            flex-direction: column;
            text-align: center;
          }

          .recommendations-carousel {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </div>
  );
};

export default PersonalizedRecommendations;
