// Auth Service - Unified Database Version
const { UserRepository } = require('../config/database');
const { hashPassword, comparePassword } = require('../utils/hashUtils');
const { generateToken } = require('../utils/jwtUtils');
const { v4: uuidv4 } = require('uuid');

class AuthService {
  static async register(userData) {
    const { 
      name, email, password, role, phone, profession, 
      license, address, aadhar, registrationNumber, website, adminCode,
      bloodGroup, location
    } = userData;
    
    // Check if user already exists
    const existing = await UserRepository.findOne({ email: email.toLowerCase() });
    if (existing) {
      throw new Error('User already exists with this email');
    }

    const hashedPassword = await hashPassword(password);
    const userId = uuidv4();
    
    // Create user object
    const userObj = {
      id: userId,
      name,
      email: email.toLowerCase(),
      password: hashedPassword,
      role: role || 'donor',
      phone,
      profession,
      license,
      address,
      aadhar,
      registrationNumber,
      website,
      adminCode,
      bloodGroup,
      location,
      verified: false,
      isVerified: false,
      kycStatus: 'pending',
      trustScore: 0,
      badge: null,
      totalDonated: 0,
      totalReceived: 0,
      campaignCount: 0,
      createdAt: new Date().toISOString()
    };

    // Remove undefined fields
    Object.keys(userObj).forEach(key => 
      userObj[key] === undefined && delete userObj[key]
    );

    // Store in Qdrant with semantic embedding
    const textForEmbedding = `${name} ${email} ${role} ${profession || ''} ${address || ''}`;
    const user = await UserRepository.create(userObj, textForEmbedding);
    
    // Generate JWT token
    const token = generateToken({ id: userId, email, role: userObj.role });
    
    // Return user without password
    const { password: _, ...userWithoutPassword } = user;
    return { user: userWithoutPassword, token };
  }

  static async login({ email, password }) {
    console.log('🔐 Login attempt:', email);
    
    // Find user by email
    const user = await UserRepository.findOne({ email: email.toLowerCase() });
    console.log('   User found:', user ? 'YES' : 'NO');
    
    if (!user) {
      throw new Error('User not found');
    }

    // Verify password
    const isMatch = await comparePassword(password, user.password);
    console.log('   Password match:', isMatch ? 'YES' : 'NO');
    
    if (!isMatch) {
      throw new Error('Invalid credentials');
    }

    // Generate token
    const token = generateToken({ id: user.id, email: user.email, role: user.role });
    console.log('   ✅ Login successful for:', user.email);
    
    // Return user without password
    const { password: _, ...userWithoutPassword } = user;
    return { user: userWithoutPassword, token };
  }

  static async getUserById(userId) {
    const user = await UserRepository.findById(userId);
    if (!user) {
      throw new Error('User not found');
    }
    const { password: _, ...userWithoutPassword } = user;
    return userWithoutPassword;
  }

  static async updateUser(userId, updateData) {
    delete updateData.password;
    const textForEmbedding = `${updateData.name || ''} ${updateData.email || ''} ${updateData.profession || ''}`;
    const user = await UserRepository.update(userId, updateData, textForEmbedding);
    const { password: _, ...userWithoutPassword } = user;
    return userWithoutPassword;
  }

  static async getAllUsers(filter = {}) {
    const users = await UserRepository.find(filter, 1000);
    return users.map(u => {
      const { password: _, ...userWithoutPassword } = u;
      return userWithoutPassword;
    });
  }

  static async searchUsers(query, limit = 20) {
    const users = await UserRepository.semanticSearch(query, limit);
    return users.map(u => {
      const { password: _, ...userWithoutPassword } = u;
      return userWithoutPassword;
    });
  }
}

module.exports = AuthService;
