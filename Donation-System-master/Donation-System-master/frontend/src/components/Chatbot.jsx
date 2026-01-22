import React, { useState, useEffect, useRef } from 'react';
import '../styles/universal.css';
import '../styles/chatbot.css';

// RAG-based chatbot that queries the backend
const Chatbot = () => {
  const [open, setOpen] = useState(false);
  const [compactMode, setCompactMode] = useState(false);
  const [messages, setMessages] = useState([
    { id: 'sys-1', from: 'bot', text: "👋 Hi! I'm your AI donation assistant powered by RAG. Ask me:\n\n• \"Which campaign should I donate to?\"\n• \"Show me urgent campaigns\"\n• \"What education campaigns are available?\"", recommendations: [] }
  ]);
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(true);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const msgRef = useRef(null);

  useEffect(() => {
    if (open && msgRef.current) msgRef.current.scrollTop = msgRef.current.scrollHeight;
  }, [messages, open]);

  // Load suggestions from API
  useEffect(() => {
    fetchSuggestions();
  }, []);

  const fetchSuggestions = async () => {
    try {
      const response = await fetch('/api/chatbot/suggestions');
      const data = await response.json();
      if (data.success) {
        setSuggestions(data.data.slice(0, 6));
      }
    } catch (error) {
      console.error('Error fetching suggestions:', error);
      setSuggestions([
        "Which campaign should I donate to?",
        "Show me urgent campaigns",
        "What education campaigns are available?",
        "How can I help children?",
        "Show me healthcare campaigns",
        "What's my donation history?"
      ]);
    }
  };

  // Determine compact mode (used on login/auth pages where .container is present)
  useEffect(() => {
    try {
      const isAuthContainer = !!document.querySelector('.container');
      const path = window.location && window.location.pathname ? window.location.pathname.toLowerCase() : '';
      const looksLikeAuth = /auth|login|organization-register|role/.test(path);
      setCompactMode(isAuthContainer || looksLikeAuth);
    } catch (e) {
      setCompactMode(false);
    }
  }, []);

  // Toggle a class on the body so the rest of the page can adjust (push) when chat is open
  useEffect(() => {
    try {
      // Clean previous classes then add the appropriate one depending on compactMode
      document.body.classList.remove('chat-open', 'chat-compact-open');
      if (open && !compactMode) {
        document.body.classList.add('chat-open');
      }
      if (open && compactMode) {
        document.body.classList.add('chat-compact-open');
      }
    } catch (e) {
      // server-side rendering or restrictive environments may fail
    }
    return () => { try { document.body.classList.remove('chat-open', 'chat-compact-open'); } catch (e) {} };
  }, [open, compactMode]);

  const send = async (text) => {
    if (!text || isLoading) return;
    
    const userMsg = { id: `u-${Date.now()}`, from: 'user', text };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);
    
    try {
      const token = localStorage.getItem('token');
      const headers = { 'Content-Type': 'application/json' };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await fetch('/api/chatbot/chat', {
        method: 'POST',
        headers,
        body: JSON.stringify({ message: text })
      });

      const data = await response.json();

      if (data.success) {
        const botMsg = { 
          id: `b-${Date.now()}`, 
          from: 'bot', 
          text: data.data.message,
          recommendations: data.data.recommendations || []
        };
        setMessages(prev => [...prev, botMsg]);
      } else {
        setMessages(prev => [...prev, { 
          id: `b-${Date.now()}`, 
          from: 'bot', 
          text: '❌ Sorry, I encountered an error. Please try again.' 
        }]);
      }
    } catch (error) {
      console.error('Chat error:', error);
      setMessages(prev => [...prev, { 
        id: `b-${Date.now()}`, 
        from: 'bot', 
        text: '❌ Connection error. Please check your connection and try again.' 
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const quickQuestions = suggestions.map((q, i) => ({ id: `q-${i}`, q }));

  useEffect(() => {
    try { localStorage.setItem('chat_suggestions_visible', showSuggestions ? 'true' : 'false'); } catch (e) {}
  }, [showSuggestions]);

  return (
    <div>
      <div className={`chatbot ${open ? 'chatbot-open' : ''}`} aria-hidden={!open}>
        <div className="chatbot-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <div style={{ fontWeight: 700 }}>🤖 AI Donation Assistant</div>
            <div style={{ fontSize: '0.9rem', color: '#666' }}>RAG-powered recommendations</div>
          </div>
          <div>
            <button aria-label="Close chat" onClick={() => setOpen(false)} style={{ background: 'transparent', border: 'none', fontSize: '1.1rem', cursor: 'pointer', padding: 6 }}>✕</button>
          </div>
        </div>

        <div className="chatbot-body" ref={msgRef}>
          {messages.map(m => (
            <div key={m.id} className={`chatbot-msg ${m.from === 'bot' ? 'bot' : 'user'}`}>
              <div className="chatbot-msg-text" style={{ whiteSpace: 'pre-wrap' }}>{m.text}</div>
              
              {/* Show campaign recommendations */}
              {m.recommendations && m.recommendations.length > 0 && (
                <div className="chatbot-recommendations" style={{ marginTop: '10px' }}>
                  {m.recommendations.map((campaign, i) => (
                    <div 
                      key={i} 
                      className="chatbot-campaign-card"
                      onClick={() => window.location.href = `/campaign/${campaign.id}`}
                      style={{
                        background: '#f8f9fa',
                        padding: '10px',
                        borderRadius: '8px',
                        marginBottom: '8px',
                        cursor: 'pointer',
                        border: '1px solid #e9ecef',
                        transition: 'all 0.2s'
                      }}
                    >
                      <div style={{ fontWeight: 600, fontSize: '0.9rem', color: '#333' }}>{campaign.title}</div>
                      <div style={{ fontSize: '0.75rem', color: '#667eea', marginBottom: '5px' }}>{campaign.category}</div>
                      <div style={{ 
                        height: '4px', 
                        background: '#e9ecef', 
                        borderRadius: '2px', 
                        overflow: 'hidden',
                        marginBottom: '5px'
                      }}>
                        <div style={{ 
                          height: '100%', 
                          width: `${Math.min(100, ((campaign.raisedAmount || 0) / (campaign.goalAmount || 1)) * 100)}%`,
                          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                          borderRadius: '2px'
                        }} />
                      </div>
                      <div style={{ fontSize: '0.75rem', color: '#666' }}>
                        ₹{(campaign.raisedAmount || 0).toLocaleString()} / ₹{(campaign.goalAmount || 0).toLocaleString()}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
          
          {/* Loading indicator */}
          {isLoading && (
            <div className="chatbot-msg bot">
              <div className="chatbot-msg-text">
                <span className="typing-dots">Thinking<span>.</span><span>.</span><span>.</span></span>
              </div>
            </div>
          )}
        </div>

        <div className="chatbot-suggestions">
          <div className="chatbot-sugg-list">
            {showSuggestions ? quickQuestions.map(s => (
              <button key={s.id} className="chatbot-sugg" onClick={() => send(s.q)}>{s.q}</button>
            )) : (
              <button className="chatbot-sugg" onClick={() => setShowSuggestions(true)}>Show suggestions</button>
            )}
          </div>
          <div className="chatbot-sugg-control">
            <button className="chatbot-sugg-toggle" onClick={() => setShowSuggestions(s => !s)}>{showSuggestions ? 'Hide' : 'Show'}</button>
          </div>
        </div>

        <div className="chatbot-input">
          <input
            aria-label="Ask the project assistant"
            placeholder="Ask about this project..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') send(input); }}
          />
          <button className="btn" onClick={() => send(input)}>Send</button>
        </div>
      </div>

      <button className={`chatbot-toggle ${open ? 'hidden' : ''}`} onClick={() => setOpen(o => !o)} aria-label="Toggle help chat">
        💬
      </button>
    </div>
  );
};

export default Chatbot;
