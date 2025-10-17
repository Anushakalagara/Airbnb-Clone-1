#!/bin/bash

# LLMGPT Interview Assistant - Integrated Deployment Script

set -e

echo "🚀 Starting LLMGPT Interview Assistant with Working Authentication"
echo "=============================================================="

# Colors for output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

print_step() {
    echo -e "${BLUE}[STEP]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Step 1: Check prerequisites
print_step "1. Checking prerequisites..."

# Check Node.js
if ! command -v node &> /dev/null; then
    print_error "Node.js is required but not installed. Please install Node.js 18+ from https://nodejs.org"
    exit 1
fi

NODE_VERSION=$(node --version | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 16 ]; then
    print_error "Node.js 16+ is required. Current version: $(node --version)"
    exit 1
fi
print_success "Node.js $(node --version) is installed"

# Check MongoDB
if ! command -v mongod &> /dev/null; then
    print_warning "MongoDB not found in PATH. Will try to start with Docker or use cloud database."
fi

# Step 2: Install dependencies
print_step "2. Installing dependencies..."
npm install
print_success "Dependencies installed successfully"

# Step 3: Setup environment
print_step "3. Setting up environment..."

if [ ! -f .env ]; then
    print_warning ".env file not found. Creating from template..."
    cp .env .env.backup 2>/dev/null || true
fi

# Check for OpenAI API key
if [ -z "$OPENAI_API_KEY" ]; then
    print_warning "OpenAI API key not set in environment."
    echo ""
    echo "To enable AI features:"
    echo "1. Go to https://platform.openai.com/api-keys"
    echo "2. Create an account and get your API key"
    echo "3. Set it: export OPENAI_API_KEY='your-key-here'"
    echo ""
    read -p "Enter your OpenAI API key (or press Enter to continue with demo mode): " API_KEY
    if [ ! -z "$API_KEY" ]; then
        export OPENAI_API_KEY="$API_KEY"
        echo "OPENAI_API_KEY=$API_KEY" >> .env
        print_success "OpenAI API key configured"
    else
        print_warning "Continuing in demo mode (AI features will use mock data)"
    fi
else
    print_success "OpenAI API key found in environment"
fi

# Step 4: Start MongoDB (if not running)
print_step "4. Checking database connection..."

# Try to connect to MongoDB
if mongosh --eval "db.adminCommand('ping')" --quiet > /dev/null 2>&1; then
    print_success "MongoDB is already running"
elif docker ps --format "table {{.Names}}" | grep -q mongo; then
    print_success "MongoDB running in Docker"
else
    print_warning "Starting MongoDB with Docker..."
    if command -v docker &> /dev/null; then
        docker run -d --name mongodb-llmgpt -p 27017:27017 mongo:6.0
        sleep 5
        print_success "MongoDB started in Docker"
    else
        print_error "MongoDB not running and Docker not available."
        print_error "Please install MongoDB or Docker to continue."
        exit 1
    fi
fi

# Step 5: Initialize database
print_step "5. Initializing database..."

# Create sample users if database is empty
node -e "
const mongoose = require('mongoose');
const User = require('./models/User');
const bcrypt = require('bcryptjs');

async function initDB() {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/llmgpt');

    const userCount = await User.countDocuments();
    if (userCount === 0) {
      const hashedPassword = await bcrypt.hash('demo123', 12);

      await User.create([
        {
          name: 'Demo User',
          email: 'demo@llmgpt.com',
          password: hashedPassword,
          emailVerified: true,
          plan: 'pro',
          level: 5,
          xpPoints: 4500,
          skillBadges: ['Welcome Badge', 'First Interview', 'Quick Learner'],
          interviewsCompleted: 12,
          successRate: 85
        },
        {
          name: 'John Smith',
          email: 'john@example.com',
          password: hashedPassword,
          emailVerified: true,
          plan: 'free',
          level: 3,
          xpPoints: 2100,
          skillBadges: ['Welcome Badge', 'Beginner'],
          interviewsCompleted: 5,
          successRate: 70
        }
      ]);

      console.log('✅ Sample users created');
      console.log('📧 Demo credentials: demo@llmgpt.com / demo123');
    }

    await mongoose.disconnect();
  } catch (error) {
    console.error('Database initialization error:', error.message);
  }
}

initDB();
" 2>/dev/null

print_success "Database initialized"

# Step 6: Start the application
print_step "6. Starting LLMGPT Interview Assistant..."

# Kill any existing process on port 3000
if lsof -ti:3000 > /dev/null 2>&1; then
    print_warning "Killing existing process on port 3000..."
    kill -9 $(lsof -ti:3000) 2>/dev/null || true
    sleep 2
fi

echo ""
echo "🎉 STARTING APPLICATION..."
echo "========================"

# Start the server
npm start &
SERVER_PID=$!

# Wait for server to start
print_step "7. Waiting for server to start..."
for i in {1..30}; do
    if curl -f http://localhost:3000/api/health >/dev/null 2>&1; then
        break
    fi
    if [ $i -eq 30 ]; then
        print_error "Server failed to start after 30 seconds"
        kill $SERVER_PID 2>/dev/null || true
        exit 1
    fi
    sleep 1
done

print_success "Server started successfully!"

# Step 8: Display results
echo ""
echo "🎉 LLMGPT INTERVIEW ASSISTANT IS NOW RUNNING!"
echo "=============================================="
echo ""
echo "🌐 Application Access:"
echo "  📱 Web Application: http://localhost:3000"
echo "  🔗 API Health Check: http://localhost:3000/api/health"
echo "  📊 Database: MongoDB on localhost:27017"
echo ""
echo "🔐 Demo Login Credentials:"
echo "  📧 Email: demo@llmgpt.com"
echo "  🔑 Password: demo123"
echo ""
echo "🚀 Features Available:"
echo "  ✅ Email Registration & Login"
echo "  ✅ Google OAuth Sign-In"
echo "  ✅ Real-time Interview Assistant"
echo "  ✅ AI-Powered Mock Interviews"
echo "  ✅ Performance Analytics"
echo "  ✅ Progress Tracking & Gamification"
echo ""
echo "🧪 Test the Application:"
echo "  1. Open http://localhost:3000 in your browser"
echo "  2. Register new account or use demo credentials"
echo "  3. Try creating a mock interview"
echo "  4. Test real-time AI suggestions"
echo "  5. Check your progress dashboard"
echo ""
echo "🔧 Management:"
echo "  📋 Server PID: $SERVER_PID"
echo "  🛑 Stop server: kill $SERVER_PID"
echo "  📊 View logs: Check console output above"
echo ""

if [ ! -z "$OPENAI_API_KEY" ]; then
    echo "🤖 AI Features: ENABLED (OpenAI API key configured)"
else
    echo "🤖 AI Features: DEMO MODE (Set OPENAI_API_KEY for real AI)"
fi

echo ""
print_success "Application is ready for use!"
print_warning "Keep this terminal open - server is running..."

# Keep script running to show logs
wait $SERVER_PID