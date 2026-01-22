// Analytics Controller - Pure Qdrant Implementation
const { UserRepository, CampaignRepository, TransactionRepository, RequestRepository } = require('../config/database');

const getAnalytics = async (req, res) => {
  try {
    // Fetch all data from Qdrant
    const users = await UserRepository.findAll(10000);
    const campaigns = await CampaignRepository.findAll(10000);
    const transactions = await TransactionRepository.findAll(10000);
    const requests = await RequestRepository.findAll(10000);

    // User Analytics
    const totalUsers = users.length;
    const usersByRole = users.reduce((acc, user) => {
      const role = user.role || 'user';
      acc[role] = (acc[role] || 0) + 1;
      return acc;
    }, {});
    const verifiedUsers = users.filter(u => u.verified).length;

    // Campaign Analytics
    const totalCampaigns = campaigns.length;
    const activeCampaigns = campaigns.filter(c => c.status === 'active' || c.status === 'approved').length;
    const pendingCampaigns = campaigns.filter(c => c.status === 'pending').length;
    const rejectedCampaigns = campaigns.filter(c => c.status === 'rejected').length;
    
    // Total raised from all campaigns
    const totalRaisedFromCampaigns = campaigns.reduce((sum, c) => sum + (c.raised || c.currentAmount || 0), 0);
    const totalCampaignGoals = campaigns.reduce((sum, c) => sum + (c.goal || c.goalAmount || 0), 0);

    // Campaign by category
    const categoryMap = {};
    campaigns.filter(c => c.status === 'active' || c.status === 'approved').forEach(c => {
      const cat = c.category || 'Other';
      if (!categoryMap[cat]) categoryMap[cat] = { count: 0, raised: 0 };
      categoryMap[cat].count++;
      categoryMap[cat].raised += (c.raised || c.currentAmount || 0);
    });

    // Request Analytics
    const totalRequests = requests.length;
    const pendingRequests = requests.filter(r => r.status === 'pending').length;
    const approvedRequests = requests.filter(r => r.status === 'approved').length;
    const sanctionedRequests = requests.filter(r => r.status === 'sanctioned').length;
    const rejectedRequests = requests.filter(r => r.status === 'rejected').length;
    const completedRequests = requests.filter(r => r.status === 'completed').length;

    // Total sanctioned amount
    const totalSanctioned = requests.reduce((sum, r) => sum + (r.sanctionedAmount || 0), 0);

    // Request amounts by status
    const requestsByStatusMap = {};
    requests.forEach(r => {
      const status = r.status || 'unknown';
      if (!requestsByStatusMap[status]) requestsByStatusMap[status] = { count: 0, totalAmount: 0 };
      requestsByStatusMap[status].count++;
      requestsByStatusMap[status].totalAmount += (r.amount || 0);
    });

    // Transaction Analytics
    const totalDonations = transactions.reduce((sum, t) => sum + (t.amount || 0), 0);
    const transactionCount = transactions.length;
    const averageDonation = transactionCount > 0 ? totalDonations / transactionCount : 0;

    // Monthly donation trends (last 6 months)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
    
    const monthlyMap = {};
    transactions.forEach(t => {
      const date = new Date(t.createdAt);
      if (date >= sixMonthsAgo) {
        const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
        if (!monthlyMap[key]) monthlyMap[key] = { count: 0, total: 0 };
        monthlyMap[key].count++;
        monthlyMap[key].total += (t.amount || 0);
      }
    });

    // Total funds raised (campaigns + direct donations + sanctioned)
    const totalRaised = totalRaisedFromCampaigns + totalDonations + totalSanctioned;

    // Category data for charts
    const categoryData = Object.entries(categoryMap).map(([name, data]) => ({
      name,
      value: data.count,
      raised: data.raised
    }));

    res.json({
      success: true,
      data: {
        // Summary Stats
        totalRaised,
        totalDonations,
        totalSanctioned,
        totalRaisedFromCampaigns,
        totalCampaignGoals,
        averageDonation,
        
        // User Stats
        totalUsers,
        verifiedUsers,
        usersByRole,
        
        // Campaign Stats
        totalCampaigns,
        activeCampaigns,
        pendingCampaigns,
        rejectedCampaigns,
        
        // Request Stats
        totalRequests,
        pendingRequests,
        approvedRequests,
        sanctionedRequests,
        rejectedRequests,
        completedRequests,
        
        // Charts Data
        categoryData,
        requestsByStatus: Object.entries(requestsByStatusMap).map(([status, data]) => ({
          status,
          count: data.count,
          amount: data.totalAmount
        })),
        monthlyDonations: Object.entries(monthlyMap)
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([month, data]) => ({
            month,
            count: data.count,
            total: data.total
          })),
        
        // Transaction Stats
        transactionCount
      }
    });
  } catch (error) {
    console.error('Analytics error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { getAnalytics };
