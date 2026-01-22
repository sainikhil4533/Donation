import React, { useState, useEffect } from 'react';
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const MultimodalSearch = () => {
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [categories, setCategories] = useState([]);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [searchMode, setSearchMode] = useState('text'); // text, category, multimodal
  const [stats, setStats] = useState(null);

  // Fetch available categories on mount
  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      const res = await axios.get(`${API_URL}/api/multimodal/categories`);
      if (res.data.success) {
        setCategories(res.data.categories);
      }
    } catch (err) {
      console.error('Failed to fetch categories:', err);
    }
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setResults([]);

    try {
      let response;
      
      if (searchMode === 'category' && selectedCategory) {
        response = await axios.post(`${API_URL}/api/multimodal/category-search`, {
          category: selectedCategory,
          limit: 10
        });
      } else if (searchMode === 'multimodal' && query && selectedCategory) {
        response = await axios.post(`${API_URL}/api/multimodal/search`, {
          query,
          imageCategory: selectedCategory,
          limit: 10
        });
      } else if (query) {
        response = await axios.post(`${API_URL}/api/multimodal/search`, {
          query,
          limit: 10
        });
      } else {
        setError('Please enter a search query or select a category');
        setLoading(false);
        return;
      }

      if (response.data.success) {
        setResults(response.data.results || []);
        setStats({
          mode: response.data.mode,
          total: response.data.results?.length || 0,
          searchType: response.data.query?.imageAnalyzed ? 'Multimodal' : 'Text'
        });
      } else {
        setError(response.data.error || 'Search failed');
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to perform search');
    } finally {
      setLoading(false);
    }
  };

  const handleAdvancedSearch = async () => {
    setLoading(true);
    setError('');

    try {
      const response = await axios.post(`${API_URL}/api/multimodal/advanced`, {
        query,
        categories: selectedCategory ? [selectedCategory] : [],
        status: 'active',
        sortBy: 'relevance',
        limit: 10
      });

      if (response.data.success) {
        setResults(response.data.results || []);
        setStats({
          mode: response.data.mode,
          total: response.data.total || 0,
          searchType: 'Advanced'
        });
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Advanced search failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-indigo-100 py-8 px-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-indigo-900 mb-2">
            🔍 Multimodal Campaign Search
          </h1>
          <p className="text-gray-600">
            Search campaigns using text, categories, or combined multimodal queries
          </p>
        </div>

        {/* Search Mode Toggle */}
        <div className="flex justify-center gap-4 mb-6">
          {['text', 'category', 'multimodal'].map((mode) => (
            <button
              key={mode}
              onClick={() => setSearchMode(mode)}
              className={`px-4 py-2 rounded-full font-medium transition-all ${
                searchMode === mode
                  ? 'bg-indigo-600 text-white shadow-lg'
                  : 'bg-white text-gray-700 hover:bg-indigo-50'
              }`}
            >
              {mode === 'text' && '📝 Text Search'}
              {mode === 'category' && '📂 Category Search'}
              {mode === 'multimodal' && '🎨 Multimodal Search'}
            </button>
          ))}
        </div>

        {/* Search Form */}
        <div className="bg-white rounded-2xl shadow-xl p-6 mb-8">
          <form onSubmit={handleSearch} className="space-y-4">
            {/* Text Input */}
            {(searchMode === 'text' || searchMode === 'multimodal') && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Search Query
                </label>
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="e.g., education for children, medical help, food donation..."
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                />
              </div>
            )}

            {/* Category Selection */}
            {(searchMode === 'category' || searchMode === 'multimodal') && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Select Category
                </label>
                <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
                  {categories.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCategory(cat.id)}
                      className={`p-3 rounded-lg border-2 transition-all ${
                        selectedCategory === cat.id
                          ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                          : 'border-gray-200 hover:border-indigo-300'
                      }`}
                    >
                      <span className="text-2xl block mb-1">
                        {cat.id === 'education' && '📚'}
                        {cat.id === 'healthcare' && '🏥'}
                        {cat.id === 'food' && '🍲'}
                        {cat.id === 'environment' && '🌳'}
                        {cat.id === 'children' && '👶'}
                        {cat.id === 'elderly' && '👴'}
                        {cat.id === 'animals' && '🐾'}
                        {cat.id === 'disaster' && '🆘'}
                        {cat.id === 'poverty' && '🏠'}
                        {cat.id === 'water' && '💧'}
                      </span>
                      <span className="text-sm font-medium">{cat.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Search Buttons */}
            <div className="flex gap-4">
              <button
                type="submit"
                disabled={loading}
                className="flex-1 bg-indigo-600 text-white py-3 px-6 rounded-lg font-medium hover:bg-indigo-700 disabled:opacity-50 transition-all"
              >
                {loading ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    Searching...
                  </span>
                ) : (
                  '🔍 Search Campaigns'
                )}
              </button>
              <button
                type="button"
                onClick={handleAdvancedSearch}
                disabled={loading}
                className="bg-purple-600 text-white py-3 px-6 rounded-lg font-medium hover:bg-purple-700 disabled:opacity-50 transition-all"
              >
                ⚡ Advanced Search
              </button>
            </div>
          </form>
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
            ❌ {error}
          </div>
        )}

        {/* Stats Bar */}
        {stats && (
          <div className="bg-indigo-50 rounded-lg px-4 py-2 mb-4 flex items-center justify-between">
            <span className="text-indigo-700 font-medium">
              Found {stats.total} campaigns
            </span>
            <span className="text-sm text-gray-600">
              Mode: {stats.mode} | Type: {stats.searchType}
            </span>
          </div>
        )}

        {/* Results Grid */}
        {results.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {results.map((campaign, index) => (
              <div
                key={campaign.id || index}
                className="bg-white rounded-xl shadow-lg overflow-hidden hover:shadow-xl transition-shadow"
              >
                {/* Campaign Image */}
                <div className="h-40 bg-gradient-to-r from-indigo-400 to-purple-500 flex items-center justify-center">
                  <span className="text-6xl">
                    {campaign.category === 'education' && '📚'}
                    {campaign.category === 'healthcare' && '🏥'}
                    {campaign.category === 'food' && '🍲'}
                    {campaign.category === 'environment' && '🌳'}
                    {!campaign.category && '💝'}
                  </span>
                </div>

                {/* Campaign Details */}
                <div className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-medium text-indigo-600 bg-indigo-50 px-2 py-1 rounded">
                      {campaign.category || 'General'}
                    </span>
                    <span className="text-xs text-green-600 font-medium">
                      {campaign.relevance} match
                    </span>
                  </div>
                  
                  <h3 className="font-bold text-gray-900 mb-2 line-clamp-2">
                    {campaign.title}
                  </h3>
                  
                  <p className="text-sm text-gray-600 mb-3 line-clamp-2">
                    {campaign.description}
                  </p>

                  {/* Progress Bar */}
                  <div className="mb-3">
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-gray-600">
                        ₹{(campaign.raised || 0).toLocaleString()}
                      </span>
                      <span className="text-gray-900 font-medium">
                        ₹{(campaign.goal || 0).toLocaleString()}
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-gradient-to-r from-indigo-500 to-purple-500 h-2 rounded-full"
                        style={{
                          width: `${Math.min(((campaign.raised || 0) / (campaign.goal || 1)) * 100, 100)}%`
                        }}
                      />
                    </div>
                  </div>

                  <button className="w-full bg-indigo-600 text-white py-2 rounded-lg font-medium hover:bg-indigo-700 transition-colors">
                    Donate Now
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Empty State */}
        {!loading && results.length === 0 && !error && (
          <div className="text-center py-12">
            <span className="text-6xl mb-4 block">🔍</span>
            <h3 className="text-xl font-medium text-gray-700 mb-2">
              Start searching for campaigns
            </h3>
            <p className="text-gray-500">
              Enter a search query or select a category to find campaigns
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default MultimodalSearch;
