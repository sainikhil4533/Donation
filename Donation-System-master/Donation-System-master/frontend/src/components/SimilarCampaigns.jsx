import React, { useState, useEffect } from 'react';
import { findSimilarCampaigns } from '../api/vectorApi';

const SimilarCampaigns = ({ campaignId, currentCampaignTitle }) => {
  const [similar, setSimilar] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchSimilar = async () => {
      if (!campaignId) return;
      
      setLoading(true);
      try {
        const response = await findSimilarCampaigns(campaignId, 4);
        setSimilar(response.similarCampaigns || []);
      } catch (err) {
        console.error('Failed to fetch similar campaigns:', err);
        setError('Could not load similar campaigns');
      } finally {
        setLoading(false);
      }
    };

    fetchSimilar();
  }, [campaignId]);

  if (loading) {
    return (
      <div className="similar-campaigns-loading">
        <div className="loading-pulse">Finding similar campaigns...</div>
      </div>
    );
  }

  if (error || similar.length === 0) {
    return null; // Don't show section if no similar campaigns
  }

  return (
    <div className="similar-campaigns-section">
      <h3>🎯 Similar Campaigns You Might Like</h3>
      <p className="section-subtitle">
        Based on AI-powered similarity matching
      </p>

      <div className="similar-grid">
        {similar.map((item, idx) => (
          <div key={item.id || idx} className="similar-card">
            <div className="similarity-score">
              {Math.round(item.score * 100)}% similar
            </div>
            
            {item.campaign.proofImages?.[0] && (
              <div className="similar-image">
                <img src={item.campaign.proofImages[0]} alt={item.campaign.title} />
              </div>
            )}

            <div className="similar-content">
              <h4>{item.campaign.title}</h4>
              <p>{item.campaign.description?.slice(0, 80)}...</p>
              
              <div className="similar-meta">
                <span className="category">{item.campaign.category}</span>
                <span className="raised">
                  ₹{item.campaign.raised?.toLocaleString()} raised
                </span>
              </div>

              <a 
                href={`/campaign/${item.campaign.mongoId}`}
                className="view-btn"
              >
                View Campaign
              </a>
            </div>
          </div>
        ))}
      </div>

      <style>{`
        .similar-campaigns-section {
          margin: 3rem 0;
          padding: 2rem;
          background: linear-gradient(135deg, #f8f9ff 0%, #f0f4ff 100%);
          border-radius: 20px;
        }

        .similar-campaigns-section h3 {
          font-size: 1.5rem;
          color: #1a1a2e;
          margin-bottom: 0.5rem;
        }

        .section-subtitle {
          color: #666;
          margin-bottom: 1.5rem;
          font-size: 0.95rem;
        }

        .similar-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
          gap: 1.5rem;
        }

        .similar-card {
          background: white;
          border-radius: 16px;
          overflow: hidden;
          box-shadow: 0 4px 15px rgba(0,0,0,0.08);
          transition: transform 0.2s;
          position: relative;
        }

        .similar-card:hover {
          transform: translateY(-4px);
        }

        .similarity-score {
          position: absolute;
          top: 10px;
          right: 10px;
          background: rgba(108, 92, 231, 0.9);
          color: white;
          padding: 0.25rem 0.75rem;
          border-radius: 20px;
          font-size: 0.75rem;
          font-weight: 600;
          z-index: 1;
        }

        .similar-image {
          height: 140px;
          overflow: hidden;
        }

        .similar-image img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .similar-content {
          padding: 1rem;
        }

        .similar-content h4 {
          font-size: 1rem;
          color: #1a1a2e;
          margin-bottom: 0.5rem;
          line-height: 1.3;
        }

        .similar-content p {
          font-size: 0.85rem;
          color: #666;
          margin-bottom: 0.75rem;
          line-height: 1.4;
        }

        .similar-meta {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 0.75rem;
          font-size: 0.8rem;
        }

        .similar-meta .category {
          background: #f0f0f0;
          padding: 0.2rem 0.5rem;
          border-radius: 4px;
          color: #555;
        }

        .similar-meta .raised {
          color: #00b894;
          font-weight: 600;
        }

        .view-btn {
          display: block;
          text-align: center;
          padding: 0.6rem;
          background: #1a1a2e;
          color: white;
          text-decoration: none;
          border-radius: 8px;
          font-size: 0.85rem;
          transition: background 0.2s;
        }

        .view-btn:hover {
          background: #2d2d44;
        }

        .similar-campaigns-loading {
          text-align: center;
          padding: 2rem;
        }

        .loading-pulse {
          color: #666;
          animation: pulse 1.5s infinite;
        }

        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }

        @media (max-width: 768px) {
          .similar-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </div>
  );
};

export default SimilarCampaigns;
