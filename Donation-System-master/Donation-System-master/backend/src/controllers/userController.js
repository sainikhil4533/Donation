// User Controller - Qdrant Vector Database Version
const { UserRepository } = require('../config/database');
const bcrypt = require('bcryptjs');

const getUsers = async (req, res) => {
  try {
    const users = await UserRepository.findAll(1000);
    users.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    // Remove passwords from response
    const safeUsers = users.map(u => {
      const { password, ...user } = u;
      return user;
    });
    res.json({ success: true, data: safeUsers });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const updateProfile = async (req, res) => {
  try {
    const { name } = req.body;
    const userId = req.user.id;

    const updatedUser = await UserRepository.update(userId, { name });
    const { password, ...userWithoutPassword } = updatedUser;

    res.json({ success: true, user: userWithoutPassword });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const updateUserPassword = async (req, res) => {
  try {
    const { id } = req.params;
    const { newPassword } = req.body;

    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({ 
        success: false, 
        message: 'Password must be at least 6 characters long' 
      });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    const user = await UserRepository.update(id, { password: hashedPassword });
    const { password, ...userWithoutPassword } = user;

    res.json({ 
      success: true, 
      message: 'Password updated successfully',
      user: userWithoutPassword 
    });
  } catch (error) {
    console.error('Error updating password:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;

    const user = await UserRepository.findById(id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (user.role === 'admin') {
      return res.status(403).json({ 
        success: false, 
        message: 'Cannot delete admin users' 
      });
    }

    await UserRepository.delete(id);

    res.json({ 
      success: true, 
      message: 'User deleted successfully',
      deletedUser: { id: user.id, email: user.email, name: user.name }
    });
  } catch (error) {
    console.error('Error deleting user:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

const getAllCredentials = async (req, res) => {
  try {
    const users = await UserRepository.findAll(1000);
    users.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    
    const credentials = users.map(user => ({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      phone: user.phone || 'N/A',
      profession: user.profession || 'N/A',
      license: user.license || 'N/A',
      address: user.address || 'N/A',
      aadhar: user.aadhar || 'N/A',
      registrationNumber: user.registrationNumber || 'N/A',
      website: user.website || 'N/A',
      trustScore: user.trustScore || 0,
      badge: user.badge || 'None',
      kycStatus: user.kycStatus || 'pending',
      isVerified: user.isVerified || false,
      createdAt: user.createdAt,
      note: '⚠️ Password is hashed and cannot be displayed for security reasons'
    }));

    res.json({ 
      success: true, 
      total: credentials.length,
      data: credentials,
      message: 'All user credentials retrieved successfully'
    });
  } catch (error) {
    console.error('Error fetching credentials:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// NEW: Semantic search for users
const searchUsers = async (req, res) => {
  try {
    const { query, limit = 20 } = req.body;
    const users = await UserRepository.semanticSearch(query, limit);
    const safeUsers = users.map(u => {
      const { password, ...user } = u;
      return user;
    });
    res.json({ success: true, data: safeUsers });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { getUsers, updateProfile, updateUserPassword, deleteUser, getAllCredentials, searchUsers };
 
