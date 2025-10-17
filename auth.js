const express = require('express');
const passport = require('passport');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { body, validationResult } = require('express-validator');
const User = require('../models/User');
const { sendVerificationEmail, sendPasswordResetEmail } = require('../services/emailService');
const router = express.Router();

// Validation middleware
const registerValidation = [
  body('name').trim().isLength({ min: 2, max: 50 }).withMessage('Name must be between 2-50 characters'),
  body('email').isEmail().normalizeEmail().withMessage('Please provide a valid email'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters long')
];

const loginValidation = [
  body('email').isEmail().normalizeEmail().withMessage('Please provide a valid email'),
  body('password').notEmpty().withMessage('Password is required')
];

// Generate JWT token
const generateToken = (user) => {
  return jwt.sign(
    { 
      userId: user._id, 
      email: user.email,
      plan: user.plan 
    },
    process.env.JWT_SECRET || 'fallback_secret',
    { expiresIn: '7d' }
  );
};

// Register with email and password
router.post('/register', registerValidation, async (req, res) => {
  try {
    // Check validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        success: false,
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { name, email, password } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ 
        success: false,
        error: 'User with this email already exists' 
      });
    }

    // Hash password
    const saltRounds = 12;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    // Generate email verification token
    const emailVerificationToken = crypto.randomBytes(32).toString('hex');

    // Create user
    const newUser = new User({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password: hashedPassword,
      emailVerificationToken,
      authProvider: 'email',
      plan: 'free',
      level: 1,
      xpPoints: 0,
      skillBadges: ['Welcome to LLMGPT!'],
      interviewsCompleted: 0,
      successRate: 0
    });

    const savedUser = await newUser.save();

    // Send verification email (optional - can skip in development)
    try {
      await sendVerificationEmail(savedUser.email, emailVerificationToken);
    } catch (emailError) {
      console.log('Email service not configured, skipping verification email');
    }

    // Generate JWT token
    const token = generateToken(savedUser);

    // Log user in immediately (skip email verification for demo)
    req.login(savedUser, (err) => {
      if (err) console.log('Session login error:', err);
    });

    console.log(`✅ New user registered: ${savedUser.email}`);

    res.status(201).json({
      success: true,
      message: 'Registration successful',
      user: {
        id: savedUser._id,
        name: savedUser.name,
        email: savedUser.email,
        plan: savedUser.plan,
        level: savedUser.level,
        xpPoints: savedUser.xpPoints,
        skillBadges: savedUser.skillBadges,
        avatar: savedUser.avatar,
        emailVerified: savedUser.emailVerified
      },
      token,
      emailVerificationSent: false // Set to true if email service is configured
    });

  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ 
      success: false,
      error: 'Registration failed',
      message: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Login with email and password
router.post('/login', loginValidation, async (req, res) => {
  try {
    // Check validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        success: false,
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { email, password } = req.body;

    // Find user
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(401).json({ 
        success: false,
        error: 'Invalid email or password' 
      });
    }

    // Check if user registered with Google
    if (user.authProvider === 'google' && !user.password) {
      return res.status(401).json({
        success: false,
        error: 'This account was created with Google. Please use Google Sign-In.'
      });
    }

    // Check password
    if (!user.password) {
      return res.status(401).json({ 
        success: false,
        error: 'Invalid email or password' 
      });
    }

    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      return res.status(401).json({ 
        success: false,
        error: 'Invalid email or password' 
      });
    }

    // Update last login
    user.lastLoginAt = new Date();
    await user.save();

    // Log user in
    req.login(user, (err) => {
      if (err) console.log('Session login error:', err);
    });

    // Generate JWT token
    const token = generateToken(user);

    console.log(`✅ User logged in: ${user.email}`);

    res.json({
      success: true,
      message: 'Login successful',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        plan: user.plan,
        level: user.level,
        xpPoints: user.xpPoints,
        skillBadges: user.skillBadges,
        interviewsCompleted: user.interviewsCompleted,
        successRate: user.successRate,
        avatar: user.avatar,
        emailVerified: user.emailVerified,
        lastLoginAt: user.lastLoginAt
      },
      token
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ 
      success: false,
      error: 'Login failed',
      message: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Google OAuth routes
router.get('/google',
  passport.authenticate('google', { 
    scope: ['profile', 'email']
  })
);

router.get('/google/callback',
  passport.authenticate('google', { 
    failureRedirect: '/?error=google_auth_failed',
    session: true
  }),
  async (req, res) => {
    try {
      // Generate JWT token for the user
      const token = generateToken(req.user);

      console.log(`✅ Google OAuth login: ${req.user.email}`);

      // Redirect to frontend with token
      res.redirect(`/?token=${token}&success=google_login`);

    } catch (error) {
      console.error('Google callback error:', error);
      res.redirect('/?error=google_callback_failed');
    }
  }
);

// Get current user (protected route)
router.get('/me', authenticateToken, async (req, res) => {
  try {
    res.json({
      success: true,
      user: {
        id: req.user._id,
        name: req.user.name,
        email: req.user.email,
        plan: req.user.plan,
        level: req.user.level,
        xpPoints: req.user.xpPoints,
        skillBadges: req.user.skillBadges,
        interviewsCompleted: req.user.interviewsCompleted,
        successRate: req.user.successRate,
        avatar: req.user.avatar,
        emailVerified: req.user.emailVerified,
        createdAt: req.user.createdAt,
        lastLoginAt: req.user.lastLoginAt,
        authProvider: req.user.authProvider
      }
    });

  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to get user data'
    });
  }
});

// Logout
router.post('/logout', (req, res) => {
  req.logout((err) => {
    if (err) {
      console.error('Logout error:', err);
      return res.status(500).json({ 
        success: false,
        error: 'Logout failed' 
      });
    }

    req.session.destroy((err) => {
      if (err) {
        console.error('Session destroy error:', err);
      }

      res.json({
        success: true,
        message: 'Logged out successfully'
      });
    });
  });
});

// Email verification
router.get('/verify-email/:token', async (req, res) => {
  try {
    const { token } = req.params;

    const user = await User.findOne({ emailVerificationToken: token });
    if (!user) {
      return res.status(400).json({
        success: false,
        error: 'Invalid or expired verification token'
      });
    }

    user.emailVerified = true;
    user.emailVerificationToken = undefined;
    await user.save();

    res.json({
      success: true,
      message: 'Email verified successfully'
    });

  } catch (error) {
    console.error('Email verification error:', error);
    res.status(500).json({
      success: false,
      error: 'Email verification failed'
    });
  }
});

// Request password reset
router.post('/forgot-password', [
  body('email').isEmail().normalizeEmail()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        success: false,
        error: 'Please provide a valid email'
      });
    }

    const { email } = req.body;
    const user = await User.findOne({ email });

    if (!user) {
      // Don't reveal if user exists for security
      return res.json({
        success: true,
        message: 'If an account with that email exists, a password reset link has been sent.'
      });
    }

    const resetToken = crypto.randomBytes(32).toString('hex');
    user.passwordResetToken = resetToken;
    user.passwordResetExpires = Date.now() + 3600000; // 1 hour
    await user.save();

    try {
      await sendPasswordResetEmail(user.email, resetToken);
    } catch (emailError) {
      console.log('Email service not configured for password reset');
    }

    res.json({
      success: true,
      message: 'If an account with that email exists, a password reset link has been sent.'
    });

  } catch (error) {
    console.error('Password reset request error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to process password reset request'
    });
  }
});

// Authentication middleware
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    return res.status(401).json({ 
      success: false,
      error: 'Access token required',
      code: 'NO_TOKEN'
    });
  }

  jwt.verify(token, process.env.JWT_SECRET || 'fallback_secret', async (err, decoded) => {
    if (err) {
      console.error('Token verification error:', err);
      return res.status(403).json({ 
        success: false,
        error: 'Invalid or expired token',
        code: 'INVALID_TOKEN'
      });
    }

    try {
      const user = await User.findById(decoded.userId).select('-password');
      if (!user) {
        return res.status(404).json({
          success: false,
          error: 'User not found',
          code: 'USER_NOT_FOUND'
        });
      }

      req.user = user;
      next();
    } catch (error) {
      console.error('User lookup error:', error);
      return res.status(500).json({
        success: false,
        error: 'Authentication failed'
      });
    }
  });
}

module.exports = { router, authenticateToken };