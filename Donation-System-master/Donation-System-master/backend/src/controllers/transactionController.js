// Transaction Controller - Qdrant Vector Database Version
const { TransactionRepository, CampaignRepository, UserRepository } = require('../config/database');
const { sendDonationConfirmationEmail, sendDonationReceivedEmail } = require('../services/emailService');
const { v4: uuidv4 } = require('uuid');

// Helper to generate QR code
const generateQRCode = () => {
  return 'QR-' + Math.random().toString(36).substring(2, 9).toUpperCase();
};

// Helper to generate impact story
const generateImpactStory = (amount, category) => {
  const stories = {
    medical: `Your ₹${amount.toLocaleString()} contribution is helping provide critical medical care.`,
    education: `Your ₹${amount.toLocaleString()} donation is supporting education for underprivileged students.`,
    food: `Your ₹${amount.toLocaleString()} helps provide nutritious meals to families in need.`,
    shelter: `Your ₹${amount.toLocaleString()} is helping build safe housing for vulnerable communities.`,
    emergency: `Your ₹${amount.toLocaleString()} provides immediate relief to those in crisis.`
  };
  return stories[category] || `Your generous donation of ₹${amount.toLocaleString()} is making a real difference!`;
};

const createDonation = async (req, res) => {
  try {
    const { donorId, campaignId, amount, isAnonymous } = req.body;

    // Get campaign details from Qdrant
    const campaign = await CampaignRepository.findById(campaignId);
    if (!campaign) {
      return res.status(404).json({ success: false, message: 'Campaign not found' });
    }

    // Generate QR code for anonymous donations
    const qrCode = isAnonymous ? generateQRCode() : null;
    const trackUrl = qrCode ? `/impact/${qrCode}` : null;
    
    // Generate impact story
    const impactStory = generateImpactStory(amount, campaign.category);

    const txnId = uuidv4();
    const txnData = {
      id: txnId,
      donorId: isAnonymous ? 'anonymous' : donorId,
      receiverId: campaign.receiverId || campaign.createdBy,
      campaignId,
      campaignTitle: campaign.title,
      amount,
      isAnonymous,
      qrCode,
      trackUrl,
      impactStory,
      status: 'completed',
      paymentId: 'pay_' + Date.now()
    };

    const textForEmbedding = `donation ${campaign.title} ${campaign.category} ${impactStory}`;
    const txn = await TransactionRepository.create(txnData, textForEmbedding);

    // Update campaign totals in Qdrant
    await CampaignRepository.update(campaignId, {
      raised: (campaign.raised || 0) + amount,
      donorCount: (campaign.donorCount || 0) + 1
    });

    // Send emails (non-blocking)
    const emailPromises = [];

    if (!isAnonymous && donorId) {
      emailPromises.push((async () => {
        try {
          const donor = await UserRepository.findById(donorId);
          if (donor && donor.email) {
            await sendDonationConfirmationEmail(donor.email, {
              donorName: donor.name || 'Valued Donor',
              amount,
              campaignTitle: campaign.title,
              campaignCategory: campaign.category || 'General',
              transactionId: txnId,
              date: new Date(),
              isAnonymous: false,
              impactStory
            });
          }
        } catch (e) {
          console.error('Donor email failed:', e.message);
        }
      })());
    }

    if (campaign.createdBy) {
      emailPromises.push((async () => {
        try {
          const receiver = await UserRepository.findById(campaign.createdBy);
          if (receiver && receiver.email) {
            const donorInfo = !isAnonymous && donorId ? await UserRepository.findById(donorId) : null;
            await sendDonationReceivedEmail(receiver.email, {
              receiverName: receiver.name || 'Campaign Owner',
              amount,
              donorName: donorInfo ? donorInfo.name : 'Anonymous Donor',
              campaignTitle: campaign.title,
              campaignCategory: campaign.category || 'General',
              transactionId: txnId,
              date: new Date(),
              isAnonymous
            });
          }
        } catch (e) {
          console.error('Receiver email failed:', e.message);
        }
      })());
    }

    Promise.all(emailPromises).catch(() => {});

    res.status(201).json({
      success: true,
      data: txn,
      message: 'Donation successful! Thank you for your contribution.'
    });
  } catch (error) {
    console.error('Donation error:', error);
    res.status(400).json({ success: false, message: error.message });
  }
};

const getImpactByQR = async (req, res) => {
  try {
    const { qr } = req.params;
    const txn = await TransactionRepository.findOne({ qrCode: qr });
    if (!txn) return res.status(404).json({ success: false, message: 'Invalid QR code' });

    const campaign = txn.campaignId ? await CampaignRepository.findById(txn.campaignId) : null;
    res.json({ success: true, data: { transaction: txn, campaign } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getTransactions = async (req, res) => {
  try {
    const txns = await TransactionRepository.findAll(100);
    txns.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    res.json({ success: true, data: txns });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Get user's donation history
const getUserTransactions = async (req, res) => {
  try {
    const { userId } = req.params;
    const txns = await TransactionRepository.find({ donorId: userId }, 100);
    txns.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    res.json({ success: true, data: txns });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { createDonation, getImpactByQR, getTransactions, getUserTransactions };
 
