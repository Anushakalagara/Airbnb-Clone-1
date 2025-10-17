const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  // Basic Information
  name: {
    type: String,
    required: true,
    trim: true,
    maxLength: 100
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
    validate: {
      validator: function(email) {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
      },
      message: 'Invalid email format'
    }
  },
  password: {
    type: String,
    minLength: 6
  },

  // Authentication
  authProvider: {
    type: String,
    enum: ['email', 'google'],
    default: 'email'
  },
  googleId: {
    type: String,
    sparse: true
  },
  avatar: {
    type: String // URL to profile picture
  },
  emailVerified: {
    type: Boolean,
    default: false
  },
  emailVerificationToken: String,
  passwordResetToken: String,
  passwordResetExpires: Date,

  // Subscription & Plan
  plan: {
    type: String,
    enum: ['free', 'pro', 'enterprise'],
    default: 'free'
  },

  // Gamification
  level: {
    type: Number,
    default: 1,
    min: 1,
    max: 100
  },
  xpPoints: {
    type: Number,
    default: 0,
    min: 0
  },
  skillBadges: [{
    type: String,
    trim: true
  }],

  // Performance Stats
  interviewsCompleted: {
    type: Number,
    default: 0,
    min: 0
  },
  successRate: {
    type: Number,
    default: 0,
    min: 0,
    max: 100
  },

  // User Preferences
  preferences: {
    theme: {
      type: String,
      enum: ['light', 'dark', 'auto'],
      default: 'light'
    },
    notifications: {
      email: { type: Boolean, default: true },
      push: { type: Boolean, default: true },
      sms: { type: Boolean, default: false }
    },
    privacy: {
      shareProgress: { type: Boolean, default: false },
      allowAnalytics: { type: Boolean, default: true }
    },
    language: {
      type: String,
      default: 'en'
    }
  },

  // Subscription Details
  subscription: {
    status: {
      type: String,
      enum: ['inactive', 'active', 'canceled', 'past_due'],
      default: 'inactive'
    },
    stripeCustomerId: String,
    stripeSubscriptionId: String,
    currentPeriodStart: Date,
    currentPeriodEnd: Date
  },

  // Profile Information
  profile: {
    targetRole: String,
    experienceLevel: {
      type: String,
      enum: ['entry', 'mid', 'senior', 'executive']
    },
    industries: [String],
    skills: [String],
    location: String,
    bio: String,
    resume: {
      fileName: String,
      fileUrl: String,
      uploadedAt: Date,
      analysis: {
        atsScore: Number,
        strengths: [String],
        improvements: [String],
        keywords: [String]
      }
    }
  },

  // Statistics
  statistics: {
    totalInterviewTime: { type: Number, default: 0 }, // in minutes
    averageScore: { type: Number, default: 0 },
    bestScore: { type: Number, default: 0 },
    streakDays: { type: Number, default: 0 },
    lastPracticeDate: Date,
    totalAISuggestions: { type: Number, default: 0 },
    improvementRate: { type: Number, default: 0 }
  },

  // Account Status
  isActive: {
    type: Boolean,
    default: true
  },
  isBanned: {
    type: Boolean,
    default: false
  },
  banReason: String,

  // Timestamps
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  },
  lastLoginAt: {
    type: Date
  }
}, {
  timestamps: true
});

// Indexes for performance
userSchema.index({ email: 1 });
userSchema.index({ googleId: 1 });
userSchema.index({ createdAt: -1 });
userSchema.index({ plan: 1 });
userSchema.index({ level: -1 });
userSchema.index({ emailVerificationToken: 1 });
userSchema.index({ passwordResetToken: 1 });

// Virtual for display name
userSchema.virtual('displayName').get(function() {
  return this.name;
});

// Update the updatedAt field before saving
userSchema.pre('save', function(next) {
  if (this.isModified()) {
    this.updatedAt = new Date();
  }
  next();
});

// Method to add experience points
userSchema.methods.addExperience = function(xpGained) {
  this.xpPoints += xpGained;

  // Level up calculation (every 1000 XP = 1 level)
  const newLevel = Math.floor(this.xpPoints / 1000) + 1;
  if (newLevel > this.level) {
    const oldLevel = this.level;
    this.level = newLevel;

    // Award badge for leveling up
    this.skillBadges.push(`Level ${newLevel} Achiever`);

    console.log(`🎉 User ${this.email} leveled up from ${oldLevel} to ${newLevel}!`);
  }

  return this.save();
};

// Method to update interview statistics
userSchema.methods.updateInterviewStats = function(score, duration) {
  this.interviewsCompleted += 1;
  this.statistics.totalInterviewTime += duration;

  // Update average score
  this.statistics.averageScore = Math.round(
    ((this.statistics.averageScore * (this.interviewsCompleted - 1)) + score) / this.interviewsCompleted
  );

  // Update best score
  if (score > this.statistics.bestScore) {
    this.statistics.bestScore = score;

    // Award badge for new best score
    if (score >= 90) {
      this.skillBadges.push('Interview Master');
    } else if (score >= 80) {
      this.skillBadges.push('Interview Expert');
    }
  }

  // Update success rate
  const successfulInterviews = this.successRate * (this.interviewsCompleted - 1) / 100;
  const newSuccessCount = score >= 75 ? successfulInterviews + 1 : successfulInterviews;
  this.successRate = Math.round((newSuccessCount / this.interviewsCompleted) * 100);

  // Update practice streak
  const today = new Date();
  const lastPractice = this.statistics.lastPracticeDate;

  if (lastPractice) {
    const daysDiff = Math.floor((today - lastPractice) / (1000 * 60 * 60 * 24));
    if (daysDiff === 1) {
      this.statistics.streakDays += 1;

      // Award streak badges
      if (this.statistics.streakDays === 7) {
        this.skillBadges.push('7-Day Streak Champion');
      } else if (this.statistics.streakDays === 30) {
        this.skillBadges.push('30-Day Dedication Master');
      }
    } else if (daysDiff > 1) {
      this.statistics.streakDays = 1;
    }
  } else {
    this.statistics.streakDays = 1;
  }

  this.statistics.lastPracticeDate = today;

  // Add XP for completing interview
  const xpEarned = Math.floor(score / 10) * 10; // 10 XP per 10 points scored
  this.addExperience(xpEarned);

  return this.save();
};

// Method to check if user can access pro features
userSchema.methods.hasProAccess = function() {
  return this.plan === 'pro' || this.plan === 'enterprise';
};

// Method to check if user has reached free plan limits
userSchema.methods.hasReachedLimit = function(feature) {
  if (this.hasProAccess()) return false;

  const limits = {
    interviews_per_month: 5,
    ai_suggestions_per_day: 10,
    resume_analyses: 1
  };

  // This would need actual usage tracking implementation
  return false;
};

// Method to get user's progress summary
userSchema.methods.getProgressSummary = function() {
  return {
    level: this.level,
    xpPoints: this.xpPoints,
    xpToNextLevel: 1000 - (this.xpPoints % 1000),
    interviewsCompleted: this.interviewsCompleted,
    successRate: this.successRate,
    averageScore: this.statistics.averageScore,
    bestScore: this.statistics.bestScore,
    streakDays: this.statistics.streakDays,
    badgesEarned: this.skillBadges.length,
    totalTime: this.statistics.totalInterviewTime
  };
};

// Static method to get leaderboard
userSchema.statics.getLeaderboard = async function(limit = 10) {
  return this.find({ isActive: true })
    .sort({ level: -1, xpPoints: -1 })
    .limit(limit)
    .select('name level xpPoints skillBadges avatar')
    .lean();
};

module.exports = mongoose.model('User', userSchema);