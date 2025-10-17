// LLMGPT Interview Assistant - Complete Authentication & Backend Integration
class LLMGPTApp {
    constructor() {
        // API Configuration
        this.apiConfig = {
            baseURL: 'http://localhost:3000',
            websocketURL: 'ws://localhost:3000',
            endpoints: {
                auth: '/api/auth',
                interviews: '/api/interviews',
                users: '/api/users',
                analytics: '/api/interviews/analytics/summary'
            }
        };

        // Application State
        this.state = {
            isAuthenticated: false,
            currentUser: null,
            authToken: null,
            socket: null,
            connectionStatus: 'connecting',
            currentInterview: null,
            backendConnected: false,
            realTimeData: {
                confidence: 0,
                clarity: 0,
                responseQuality: 0
            },
            userStats: {
                level: 1,
                xpPoints: 0,
                successRate: 0,
                interviewsCompleted: 0,
                badgesEarned: 0,
                totalTime: 0
            },
            authMode: 'login' // 'login', 'register', 'reset'
        };

        // Charts and UI Elements
        this.charts = {
            performanceChart: null
        };

        // Authentication validation rules
        this.validation = {
            email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
            password: {
                minLength: 8,
                hasUppercase: /[A-Z]/,
                hasLowercase: /[a-z]/,
                hasNumbers: /\d/,
                hasSpecialChars: /[!@#$%^&*(),.?":{}|<>]/
            }
        };

        console.log('🚀 LLMGPT App constructor initialized');
    }

    // Initialize Application
    async init() {
        console.log('🚀 Initializing LLMGPT Interview Assistant...');
        
        try {
            this.showLoading('Initializing application...');
            
            // Initialize theme first
            this.initializeTheme();
            
            // Setup axios with error handling for localhost
            this.setupAxios();
            
            // Initialize Google Sign-In
            this.initializeGoogleSignIn();
            
            // Setup event listeners after DOM is ready
            if (document.readyState === 'loading') {
                document.addEventListener('DOMContentLoaded', () => this.setupApplication());
            } else {
                this.setupApplication();
            }
            
        } catch (error) {
            console.error('❌ Initialization error:', error);
            this.hideLoading();
            this.updateConnectionStatus('offline');
            this.showNotification('Application initialized with errors', 'warning');
        }
    }

    async setupApplication() {
        console.log('🔧 Setting up application components...');
        
        try {
            // Setup event listeners
            this.setupEventListeners();
            
            // Try to check auth token (will work with localStorage)
            await this.checkAuthToken();
            
            // Try to connect to backend
            await this.attemptBackendConnection();
            
            // Initialize UI components
            this.initializeUI();
            
            this.hideLoading();
            this.showNotification('LLMGPT Interview Assistant ready!', 'success');
            console.log('✅ Application setup completed successfully');
            
        } catch (error) {
            console.error('❌ Setup error:', error);
            this.hideLoading();
            this.updateConnectionStatus('offline');
            this.showNotification('Application running in demo mode', 'info');
        }
    }

    // Setup Axios Configuration
    setupAxios() {
        if (typeof axios !== 'undefined') {
            axios.defaults.baseURL = this.apiConfig.baseURL;
            axios.defaults.timeout = 10000;
            
            // Request interceptor to add auth token
            axios.interceptors.request.use(
                (config) => {
                    if (this.state.authToken) {
                        config.headers.Authorization = `Bearer ${this.state.authToken}`;
                    }
                    return config;
                },
                (error) => Promise.reject(error)
            );

            // Response interceptor for error handling
            axios.interceptors.response.use(
                (response) => response,
                async (error) => {
                    if (error.response?.status === 401) {
                        await this.handleAuthExpiry();
                    }
                    return Promise.reject(error);
                }
            );
        }
    }

    // Initialize Google Sign-In
    initializeGoogleSignIn() {
        // Create global callback function for Google Sign-In
        window.handleCredentialResponse = (response) => {
            this.handleGoogleSignIn(response);
        };

        console.log('🔗 Google Sign-In initialized');
    }

    // Attempt Backend Connection
    async attemptBackendConnection() {
        try {
            console.log('🔗 Attempting backend connection...');
            
            // Try to ping the backend
            if (typeof axios !== 'undefined') {
                const response = await axios.get('/api/health', { timeout: 5000 });
                
                if (response.status === 200) {
                    this.state.backendConnected = true;
                    this.updateBackendStatus('online', 'Backend connected successfully');
                    this.updateConnectionStatus('online');
                    console.log('✅ Backend connection successful');
                    return true;
                }
            }
        } catch (error) {
            console.log('❌ Backend connection failed (expected in demo):', error.message);
            this.state.backendConnected = false;
            this.updateBackendStatus('error', 'Backend unavailable - running in demo mode');
            this.updateConnectionStatus('offline');
            return false;
        }
    }

    // Setup Event Listeners
    setupEventListeners() {
        console.log('🎯 Setting up event listeners...');
        
        // Theme toggle
        this.bindEvent('themeToggle', 'click', (e) => {
            e.preventDefault();
            this.toggleTheme();
        });
        
        // Authentication buttons
        this.bindEvent('loginBtn', 'click', (e) => {
            e.preventDefault();
            console.log('Login button clicked');
            this.showAuthModal('login');
        });
        
        this.bindEvent('registerBtn', 'click', (e) => {
            e.preventDefault();
            console.log('Register button clicked');
            this.showAuthModal('register');
        });
        
        this.bindEvent('logoutBtn', 'click', (e) => {
            e.preventDefault();
            this.logout();
        });
        
        // Modal controls
        this.bindEvent('closeAuthBtn', 'click', (e) => {
            e.preventDefault();
            this.closeAuthModal();
        });
        
        this.bindEvent('closeVerificationBtn', 'click', (e) => {
            e.preventDefault();
            this.closeModal('emailVerificationModal');
        });
        
        this.bindEvent('authSwitchBtn', 'click', (e) => {
            e.preventDefault();
            console.log('Auth switch button clicked');
            this.switchAuthMode();
        });
        
        this.bindEvent('forgotPasswordBtn', 'click', (e) => {
            e.preventDefault();
            this.showResetPassword();
        });
        
        this.bindEvent('backToLoginBtn', 'click', (e) => {
            e.preventDefault();
            this.showAuthModal('login');
        });
        
        // Form submissions
        this.bindEvent('loginForm', 'submit', (e) => {
            e.preventDefault();
            this.handleLogin(e);
        });
        
        this.bindEvent('registerForm', 'submit', (e) => {
            e.preventDefault();
            this.handleRegister(e);
        });
        
        this.bindEvent('resetPasswordForm', 'submit', (e) => {
            e.preventDefault();
            this.handlePasswordReset(e);
        });
        
        // Password toggles
        this.bindEvent('loginPasswordToggle', 'click', (e) => {
            e.preventDefault();
            this.togglePasswordVisibility('loginPassword', 'loginPasswordToggle');
        });
        
        this.bindEvent('registerPasswordToggle', 'click', (e) => {
            e.preventDefault();
            this.togglePasswordVisibility('registerPassword', 'registerPasswordToggle');
        });
        
        this.bindEvent('confirmPasswordToggle', 'click', (e) => {
            e.preventDefault();
            this.togglePasswordVisibility('confirmPassword', 'confirmPasswordToggle');
        });
        
        // Real-time validation
        this.bindEvent('registerPassword', 'input', (e) => {
            this.validatePasswordStrength(e.target.value);
        });
        
        this.bindEvent('confirmPassword', 'input', () => {
            this.validatePasswordConfirmation();
        });
        
        this.bindEvent('loginEmail', 'blur', () => {
            this.validateEmail('loginEmail', 'loginEmailError');
        });
        
        this.bindEvent('registerEmail', 'blur', () => {
            this.validateEmail('registerEmail', 'registerEmailError');
        });
        
        this.bindEvent('registerName', 'blur', () => {
            this.validateName();
        });
        
        // Navigation
        this.bindEvent('startJourneyBtn', 'click', (e) => {
            e.preventDefault();
            console.log('Start Journey button clicked');
            this.handleStartJourney();
        });
        
        this.bindEvent('watchDemoBtn', 'click', (e) => {
            e.preventDefault();
            console.log('Watch Demo button clicked');
            this.showDemo();
        });
        
        this.bindEvent('backToHeroBtn', 'click', (e) => {
            e.preventDefault();
            this.showHero();
        });
        
        // Dashboard features
        this.bindEvent('startPracticeBtn', 'click', (e) => {
            e.preventDefault();
            this.startInterviewPractice();
        });
        
        this.bindEvent('joinSessionBtn', 'click', (e) => {
            e.preventDefault();
            this.joinLiveSession();
        });
        
        this.bindEvent('retryConnectionBtn', 'click', (e) => {
            e.preventDefault();
            this.retryBackendConnection();
        });
        
        // Interview modal
        this.bindEvent('closeInterviewBtn', 'click', (e) => {
            e.preventDefault();
            this.closeModal('interviewModal');
        });
        
        this.bindEvent('cancelInterviewBtn', 'click', (e) => {
            e.preventDefault();
            this.closeModal('interviewModal');
        });
        
        this.bindEvent('beginInterviewBtn', 'click', (e) => {
            e.preventDefault();
            this.beginInterview();
        });
        
        // Email verification actions
        this.bindEvent('resendVerificationBtn', 'click', (e) => {
            e.preventDefault();
            this.resendVerificationEmail();
        });
        
        this.bindEvent('changeEmailBtn', 'click', (e) => {
            e.preventDefault();
            this.changeEmailAddress();
        });
        
        // File upload
        this.setupFileUpload();
        
        // Chat functionality
        this.bindEvent('sendMessage', 'click', () => {
            this.sendChatMessage();
        });
        
        this.bindEvent('chatInput', 'keypress', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                this.sendChatMessage();
            }
        });
        
        // AI Avatar interaction
        this.bindEvent('aiAvatar', 'click', () => {
            this.showNotification("Hi! I'm Aria, your AI interview coach. Ready to succeed! 🤖", 'info');
        });
        
        // Footer links
        const footerLinks = document.querySelectorAll('.footer-link');
        footerLinks.forEach((link, index) => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const linkText = link.textContent;
                
                // Different actions for different footer links
                if (linkText === 'AI Practice Sessions') {
                    this.handleStartJourney();
                } else if (linkText === 'Help Center') {
                    this.showDemo();
                } else {
                    this.showNotification(`${linkText} feature coming soon! 🔗`, 'info');
                }
            });
        });
        
        // Modal backdrop clicks
        document.querySelectorAll('.modal').forEach(modal => {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    this.closeModal(modal.id);
                }
            });
        });
        
        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => this.handleKeyboard(e));
        
        // Window events
        window.addEventListener('beforeunload', () => this.cleanup());
        
        console.log('🎯 All event listeners attached successfully');
    }

    // Helper method to bind events safely with better error handling
    bindEvent(elementId, eventType, handler) {
        const element = document.getElementById(elementId);
        if (element) {
            element.addEventListener(eventType, handler);
            console.log(`✅ ${elementId} ${eventType} listener attached`);
            return true;
        } else {
            console.log(`❌ Element ${elementId} not found`);
            return false;
        }
    }

    // Authentication Methods
    async checkAuthToken() {
        const token = localStorage.getItem('llmgpt_token');
        const userData = localStorage.getItem('llmgpt_user');
        
        if (token && userData) {
            try {
                this.state.authToken = token;
                this.state.currentUser = JSON.parse(userData);
                this.state.isAuthenticated = true;
                
                // Try to validate token with backend if connected
                if (this.state.backendConnected) {
                    const isValid = await this.validateTokenWithBackend(token);
                    if (!isValid) {
                        this.clearAuthData();
                        return false;
                    }
                }
                
                this.updateAuthUI();
                console.log('✅ Authentication restored from localStorage');
                return true;
                
            } catch (error) {
                console.error('❌ Token validation failed:', error);
                this.clearAuthData();
            }
        }
        return false;
    }

    async validateTokenWithBackend(token) {
        try {
            const response = await axios.get('/api/auth/validate', {
                headers: { Authorization: `Bearer ${token}` }
            });
            return response.status === 200;
        } catch (error) {
            return false;
        }
    }

    async handleLogin(e) {
        e.preventDefault();
        console.log('🔐 Login form submitted');
        
        const email = document.getElementById('loginEmail')?.value?.trim();
        const password = document.getElementById('loginPassword')?.value;
        
        // Clear previous errors
        this.clearFieldErrors(['loginEmailError', 'loginPasswordError']);
        
        // Validation
        if (!this.validateLoginForm(email, password)) {
            return;
        }
        
        try {
            this.setButtonLoading('loginSubmitBtn', true);
            this.showLoading('Signing in...');
            
            if (this.state.backendConnected) {
                // Real backend authentication
                const response = await axios.post('/api/auth/login', {
                    email,
                    password
                });
                
                const { token, user } = response.data;
                await this.handleAuthSuccess(token, user, 'Welcome back!');
                
            } else {
                // Demo mode authentication
                await this.handleDemoLogin(email, password);
            }
            
        } catch (error) {
            console.error('❌ Login failed:', error);
            
            if (error.response?.status === 401) {
                this.showFieldError('loginPasswordError', 'Invalid email or password');
            } else if (error.response?.status === 403) {
                this.showFieldError('loginEmailError', 'Account not verified. Check your email.');
            } else {
                this.showNotification('Login failed. Please try again.', 'error');
            }
        } finally {
            this.setButtonLoading('loginSubmitBtn', false);
            this.hideLoading();
        }
    }

    async handleDemoLogin(email, password) {
        // Simulate API delay
        await new Promise(resolve => setTimeout(resolve, 1500));
        
        // Demo credentials check
        if (email === 'demo@llmgpt.com' && password === 'demo123') {
            const demoUser = {
                id: 'demo-user-1',
                name: 'Demo User',
                email: email,
                level: 5,
                xpPoints: 2250,
                profilePicture: null
            };
            
            const demoToken = 'demo-token-' + Date.now();
            await this.handleAuthSuccess(demoToken, demoUser, 'Welcome back, Demo User!');
        } else {
            // Create new demo user for any other valid email
            const userName = email.split('@')[0] || 'User';
            const demoUser = {
                id: 'demo-user-' + Date.now(),
                name: userName.charAt(0).toUpperCase() + userName.slice(1),
                email: email,
                level: 1,
                xpPoints: 0,
                profilePicture: null
            };
            
            const demoToken = 'demo-token-' + Date.now();
            await this.handleAuthSuccess(demoToken, demoUser, `Welcome, ${demoUser.name}!`);
        }
    }

    async handleRegister(e) {
        e.preventDefault();
        console.log('🔐 Register form submitted');
        
        const name = document.getElementById('registerName')?.value?.trim();
        const email = document.getElementById('registerEmail')?.value?.trim();
        const password = document.getElementById('registerPassword')?.value;
        const confirmPassword = document.getElementById('confirmPassword')?.value;
        const agreeTerms = document.getElementById('agreeTerms')?.checked;
        
        // Clear previous errors
        this.clearFieldErrors(['registerNameError', 'registerEmailError', 'registerPasswordError', 'confirmPasswordError']);
        
        // Validation
        if (!this.validateRegisterForm(name, email, password, confirmPassword, agreeTerms)) {
            return;
        }
        
        try {
            this.setButtonLoading('registerSubmitBtn', true);
            this.showLoading('Creating your account...');
            
            if (this.state.backendConnected) {
                // Real backend registration
                const response = await axios.post('/api/auth/register', {
                    name,
                    email,
                    password
                });
                
                if (response.data.requiresVerification) {
                    this.showEmailVerification(email);
                } else {
                    const { token, user } = response.data;
                    await this.handleAuthSuccess(token, user, `Welcome to LLMGPT, ${name}!`);
                }
                
            } else {
                // Demo mode registration
                await this.handleDemoRegister(name, email, password);
            }
            
        } catch (error) {
            console.error('❌ Registration failed:', error);
            
            if (error.response?.status === 409) {
                this.showFieldError('registerEmailError', 'An account with this email already exists');
            } else {
                this.showNotification('Registration failed. Please try again.', 'error');
            }
        } finally {
            this.setButtonLoading('registerSubmitBtn', false);
            this.hideLoading();
        }
    }

    async handleDemoRegister(name, email, password) {
        // Simulate API delay
        await new Promise(resolve => setTimeout(resolve, 2000));
        
        const demoUser = {
            id: 'demo-user-' + Date.now(),
            name: name,
            email: email,
            level: 1,
            xpPoints: 0,
            profilePicture: null
        };
        
        const demoToken = 'demo-token-' + Date.now();
        
        // In demo mode, show verification modal first
        this.showEmailVerification(email);
        
        // Auto-verify after 3 seconds for demo
        setTimeout(async () => {
            this.closeModal('emailVerificationModal');
            await this.handleAuthSuccess(demoToken, demoUser, `Welcome to LLMGPT, ${name}!`);
            this.showNotification('Email verified! Account created successfully.', 'success');
        }, 3000);
    }

    async handlePasswordReset(e) {
        e.preventDefault();
        
        const email = document.getElementById('resetEmail')?.value?.trim();
        
        this.clearFieldErrors(['resetEmailError']);
        
        if (!this.validateEmail('resetEmail', 'resetEmailError')) {
            return;
        }
        
        try {
            this.setButtonLoading('resetSubmitBtn', true);
            this.showLoading('Sending reset instructions...');
            
            if (this.state.backendConnected) {
                await axios.post('/api/auth/reset-password', { email });
            } else {
                // Simulate API delay for demo
                await new Promise(resolve => setTimeout(resolve, 2000));
            }
            
            this.showNotification('Password reset instructions sent to your email!', 'success');
            this.showAuthModal('login');
            
        } catch (error) {
            console.error('❌ Password reset failed:', error);
            this.showNotification('Failed to send reset email. Please try again.', 'error');
        } finally {
            this.setButtonLoading('resetSubmitBtn', false);
            this.hideLoading();
        }
    }

    async handleGoogleSignIn(response) {
        try {
            this.showLoading('Signing in with Google...');
            
            if (this.state.backendConnected) {
                // Send Google token to backend
                const backendResponse = await axios.post('/api/auth/google', {
                    credential: response.credential
                });
                
                const { token, user } = backendResponse.data;
                await this.handleAuthSuccess(token, user, `Welcome, ${user.name}!`);
                
            } else {
                // Demo mode - decode JWT token (client-side only for demo)
                const payload = this.decodeGoogleJWT(response.credential);
                
                if (payload) {
                    const googleUser = {
                        id: 'google-user-' + Date.now(),
                        name: payload.name,
                        email: payload.email,
                        profilePicture: payload.picture,
                        level: 1,
                        xpPoints: 0
                    };
                    
                    const demoToken = 'google-demo-token-' + Date.now();
                    await this.handleAuthSuccess(demoToken, googleUser, `Welcome, ${googleUser.name}!`);
                } else {
                    // Fallback for demo
                    this.showNotification('Google Sign-In simulation - please use email registration instead', 'info');
                }
            }
            
        } catch (error) {
            console.error('❌ Google sign-in failed:', error);
            this.showNotification('Google sign-in unavailable in demo mode. Please use email registration.', 'info');
        } finally {
            this.hideLoading();
        }
    }

    // Decode Google JWT for demo purposes (not for production!)
    decodeGoogleJWT(token) {
        try {
            const base64Url = token.split('.')[1];
            const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
            const jsonPayload = decodeURIComponent(atob(base64).split('').map(function(c) {
                return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
            }).join(''));
            
            return JSON.parse(jsonPayload);
        } catch (error) {
            console.error('Failed to decode Google JWT:', error);
            return null;
        }
    }

    async handleAuthSuccess(token, user, message) {
        this.state.authToken = token;
        this.state.currentUser = user;
        this.state.isAuthenticated = true;
        
        // Save to localStorage
        localStorage.setItem('llmgpt_token', token);
        localStorage.setItem('llmgpt_user', JSON.stringify(user));
        
        // Update UI
        this.updateAuthUI();
        this.closeAuthModal();
        
        // Load user data and show dashboard
        await this.loadUserData();
        this.showDashboard();
        
        this.showNotification(message, 'success');
        console.log('✅ Authentication successful:', user.name);
    }

    async logout() {
        try {
            if (this.state.backendConnected && this.state.authToken) {
                // Logout from backend
                await axios.post('/api/auth/logout');
            }
        } catch (error) {
            console.log('Logout request failed (non-critical):', error);
        }
        
        this.clearAuthData();
        this.disconnectWebSocket();
        this.showHero();
        this.showNotification('Logged out successfully', 'success');
    }

    clearAuthData() {
        this.state.isAuthenticated = false;
        this.state.currentUser = null;
        this.state.authToken = null;
        
        localStorage.removeItem('llmgpt_token');
        localStorage.removeItem('llmgpt_user');
        this.updateAuthUI();
    }

    async handleAuthExpiry() {
        this.clearAuthData();
        this.showNotification('Session expired. Please log in again.', 'warning');
        this.showAuthModal('login');
    }

    // Validation Methods
    validateLoginForm(email, password) {
        let isValid = true;
        
        if (!email) {
            this.showFieldError('loginEmailError', 'Email is required');
            isValid = false;
        } else if (!this.validation.email.test(email)) {
            this.showFieldError('loginEmailError', 'Please enter a valid email address');
            isValid = false;
        }
        
        if (!password) {
            this.showFieldError('loginPasswordError', 'Password is required');
            isValid = false;
        }
        
        return isValid;
    }

    validateRegisterForm(name, email, password, confirmPassword, agreeTerms) {
        let isValid = true;
        
        if (!name || name.length < 2) {
            this.showFieldError('registerNameError', 'Name must be at least 2 characters');
            isValid = false;
        }
        
        if (!email) {
            this.showFieldError('registerEmailError', 'Email is required');
            isValid = false;
        } else if (!this.validation.email.test(email)) {
            this.showFieldError('registerEmailError', 'Please enter a valid email address');
            isValid = false;
        }
        
        const passwordStrength = this.getPasswordStrength(password);
        if (passwordStrength.score < 3) {
            this.showFieldError('registerPasswordError', 'Password is too weak');
            isValid = false;
        }
        
        if (password !== confirmPassword) {
            this.showFieldError('confirmPasswordError', 'Passwords do not match');
            isValid = false;
        }
        
        if (!agreeTerms) {
            this.showNotification('Please agree to the Terms of Service and Privacy Policy', 'error');
            isValid = false;
        }
        
        return isValid;
    }

    validateEmail(fieldId, errorId) {
        const email = document.getElementById(fieldId)?.value?.trim();
        
        if (!email) {
            this.showFieldError(errorId, 'Email is required');
            return false;
        }
        
        if (!this.validation.email.test(email)) {
            this.showFieldError(errorId, 'Please enter a valid email address');
            return false;
        }
        
        this.clearFieldErrors([errorId]);
        return true;
    }

    validateName() {
        const name = document.getElementById('registerName')?.value?.trim();
        
        if (!name || name.length < 2) {
            this.showFieldError('registerNameError', 'Name must be at least 2 characters');
            return false;
        }
        
        this.clearFieldErrors(['registerNameError']);
        return true;
    }

    validatePasswordStrength(password) {
        const strength = this.getPasswordStrength(password);
        const strengthFill = document.getElementById('strengthFill');
        const strengthText = document.getElementById('strengthText');
        
        if (strengthFill && strengthText) {
            strengthFill.className = `strength-fill ${strength.level}`;
            strengthText.textContent = strength.text;
        }
        
        return strength.score >= 3;
    }

    validatePasswordConfirmation() {
        const password = document.getElementById('registerPassword')?.value;
        const confirmPassword = document.getElementById('confirmPassword')?.value;
        
        if (confirmPassword && password !== confirmPassword) {
            this.showFieldError('confirmPasswordError', 'Passwords do not match');
            return false;
        }
        
        this.clearFieldErrors(['confirmPasswordError']);
        return true;
    }

    getPasswordStrength(password) {
        let score = 0;
        let text = 'Very weak';
        let level = 'weak';
        
        if (!password) return { score: 0, text: 'Enter a password', level: 'weak' };
        
        // Length check
        if (password.length >= this.validation.password.minLength) score++;
        
        // Character type checks
        if (this.validation.password.hasLowercase.test(password)) score++;
        if (this.validation.password.hasUppercase.test(password)) score++;
        if (this.validation.password.hasNumbers.test(password)) score++;
        if (this.validation.password.hasSpecialChars.test(password)) score++;
        
        switch (score) {
            case 0:
            case 1:
                text = 'Very weak';
                level = 'weak';
                break;
            case 2:
                text = 'Weak';
                level = 'weak';
                break;
            case 3:
                text = 'Fair';
                level = 'fair';
                break;
            case 4:
                text = 'Good';
                level = 'good';
                break;
            case 5:
                text = 'Strong';
                level = 'strong';
                break;
        }
        
        return { score, text, level };
    }

    // UI Helper Methods
    showFieldError(fieldId, message) {
        const errorElement = document.getElementById(fieldId);
        if (errorElement) {
            errorElement.innerHTML = `<i class="fas fa-exclamation-triangle"></i> ${message}`;
            errorElement.classList.remove('hidden');
        }

        // Clear error state from input
        const inputId = fieldId.replace('Error', '');
        const input = document.getElementById(inputId);
        if (input) {
            input.classList.add('error');
        }
    }

    clearFieldErrors(errorIds) {
        errorIds.forEach(errorId => {
            const errorElement = document.getElementById(errorId);
            if (errorElement) {
                errorElement.classList.add('hidden');
                errorElement.textContent = '';
            }
            
            // Clear error state from input
            const inputId = errorId.replace('Error', '');
            const input = document.getElementById(inputId);
            if (input) {
                input.classList.remove('error');
            }
        });
    }

    setButtonLoading(buttonId, loading) {
        const button = document.getElementById(buttonId);
        const spinner = button?.querySelector('.btn-spinner');
        
        if (button && spinner) {
            if (loading) {
                button.classList.add('loading');
                spinner.classList.remove('hidden');
                button.disabled = true;
            } else {
                button.classList.remove('loading');
                spinner.classList.add('hidden');
                button.disabled = false;
            }
        }
    }

    togglePasswordVisibility(inputId, toggleId) {
        const input = document.getElementById(inputId);
        const toggle = document.getElementById(toggleId);
        const icon = toggle?.querySelector('i');
        
        if (input && icon) {
            if (input.type === 'password') {
                input.type = 'text';
                icon.className = 'fas fa-eye-slash';
            } else {
                input.type = 'password';
                icon.className = 'fas fa-eye';
            }
        }
    }

    // Modal Management
    showAuthModal(mode = 'login') {
        console.log('📱 Showing auth modal:', mode);
        this.state.authMode = mode;
        
        const modal = document.getElementById('authModal');
        const authTitle = document.getElementById('authTitle');
        const loginForm = document.getElementById('loginForm');
        const registerForm = document.getElementById('registerForm');
        const resetForm = document.getElementById('resetPasswordForm');
        const authSwitch = document.querySelector('.auth-switch');
        const googleSection = document.getElementById('googleSigninSection');
        
        // Hide all forms first
        [loginForm, registerForm, resetForm].forEach(form => {
            if (form) form.classList.add('hidden');
        });
        
        switch (mode) {
            case 'login':
                if (authTitle) authTitle.textContent = 'Welcome Back';
                if (loginForm) loginForm.classList.remove('hidden');
                if (authSwitch) authSwitch.style.display = 'block';
                if (googleSection) googleSection.style.display = 'block';
                this.updateAuthSwitch("Don't have an account?", 'Sign up');
                break;
                
            case 'register':
                if (authTitle) authTitle.textContent = 'Create Account';
                if (registerForm) registerForm.classList.remove('hidden');
                if (authSwitch) authSwitch.style.display = 'block';
                if (googleSection) googleSection.style.display = 'block';
                this.updateAuthSwitch('Already have an account?', 'Sign in');
                break;
                
            case 'reset':
                if (authTitle) authTitle.textContent = 'Reset Password';
                if (resetForm) resetForm.classList.remove('hidden');
                if (authSwitch) authSwitch.style.display = 'none';
                if (googleSection) googleSection.style.display = 'none';
                break;
        }
        
        if (modal) {
            modal.classList.remove('hidden');
            document.body.style.overflow = 'hidden';
            
            // Focus first input after modal animation
            setTimeout(() => {
                const firstInput = modal.querySelector('input[type="text"], input[type="email"]');
                if (firstInput) {
                    firstInput.focus();
                }
            }, 150);
        }
    }

    updateAuthSwitch(text, buttonText) {
        const authSwitchText = document.getElementById('authSwitchText');
        const authSwitchBtn = document.getElementById('authSwitchBtn');
        
        if (authSwitchText) authSwitchText.textContent = text;
        if (authSwitchBtn) authSwitchBtn.textContent = buttonText;
    }

    switchAuthMode() {
        const newMode = this.state.authMode === 'login' ? 'register' : 'login';
        console.log('🔄 Switching auth mode from', this.state.authMode, 'to', newMode);
        this.showAuthModal(newMode);
    }

    showResetPassword() {
        this.showAuthModal('reset');
    }

    closeAuthModal() {
        console.log('❌ Closing auth modal');
        const modal = document.getElementById('authModal');
        if (modal) {
            modal.classList.add('hidden');
            document.body.style.overflow = '';
        }
        
        // Clear form errors when closing
        this.clearFieldErrors([
            'loginEmailError', 'loginPasswordError',
            'registerNameError', 'registerEmailError', 'registerPasswordError', 'confirmPasswordError',
            'resetEmailError'
        ]);
        
        // Reset forms
        document.querySelectorAll('.auth-form').forEach(form => {
            if (form.tagName === 'FORM') {
                form.reset();
            }
        });
        
        // Clear password strength indicator
        const strengthFill = document.getElementById('strengthFill');
        const strengthText = document.getElementById('strengthText');
        if (strengthFill && strengthText) {
            strengthFill.className = 'strength-fill';
            strengthFill.style.width = '0%';
            strengthText.textContent = 'Password strength';
        }
    }

    showEmailVerification(email) {
        const modal = document.getElementById('emailVerificationModal');
        const message = document.getElementById('verificationMessage');
        
        if (message) {
            message.textContent = `We've sent a verification link to ${email}. Please click the link to activate your account.`;
        }
        
        if (modal) {
            modal.classList.remove('hidden');
            document.body.style.overflow = 'hidden';
        }
    }

    closeModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.classList.add('hidden');
            document.body.style.overflow = '';
        }
    }

    async resendVerificationEmail() {
        try {
            this.showLoading('Resending verification email...');
            
            if (this.state.backendConnected) {
                await axios.post('/api/auth/resend-verification');
            } else {
                await new Promise(resolve => setTimeout(resolve, 1000));
            }
            
            this.showNotification('Verification email sent!', 'success');
            
        } catch (error) {
            this.showNotification('Failed to resend email. Please try again.', 'error');
        } finally {
            this.hideLoading();
        }
    }

    changeEmailAddress() {
        this.closeModal('emailVerificationModal');
        this.showAuthModal('register');
    }

    // Backend Status Management
    updateBackendStatus(status, message) {
        const statusIcon = document.getElementById('backendStatusIcon');
        const statusTitle = document.getElementById('backendStatusTitle');
        const statusMessage = document.getElementById('backendStatusMessage');
        
        if (statusIcon) {
            statusIcon.className = `status-icon ${status}`;
        }
        
        if (statusTitle) {
            const titles = {
                connecting: 'Connecting to Backend',
                online: 'Backend Connected',
                error: 'Backend Unavailable'
            };
            statusTitle.textContent = titles[status] || 'Backend Status';
        }
        
        if (statusMessage) {
            statusMessage.textContent = message;
        }
    }

    async retryBackendConnection() {
        this.updateBackendStatus('connecting', 'Attempting to reconnect...');
        const connected = await this.attemptBackendConnection();
        
        if (connected) {
            this.showNotification('Backend connection restored!', 'success');
        } else {
            this.showNotification('Connection failed. Running in demo mode.', 'warning');
        }
    }

    // Navigation Methods
    handleStartJourney() {
        console.log('🚀 Start Journey - authenticated:', this.state.isAuthenticated);
        if (this.state.isAuthenticated) {
            this.showDashboard();
        } else {
            this.showAuthModal('register');
        }
    }

    showHero() {
        console.log('🏠 Showing hero section');
        const hero = document.getElementById('hero');
        const dashboard = document.getElementById('dashboard');
        
        if (hero) hero.classList.remove('hidden');
        if (dashboard) dashboard.classList.add('hidden');
    }

    showDashboard() {
        console.log('📊 Showing dashboard - authenticated:', this.state.isAuthenticated);
        if (!this.state.isAuthenticated) {
            this.showAuthModal('login');
            return;
        }

        const hero = document.getElementById('hero');
        const dashboard = document.getElementById('dashboard');
        
        if (hero) hero.classList.add('hidden');
        if (dashboard) dashboard.classList.remove('hidden');
        
        // Initialize chart when dashboard is shown
        setTimeout(() => {
            if (!this.charts.performanceChart) {
                this.loadAnalyticsData();
            }
        }, 100);
    }

    showDemo() {
        console.log('🎬 Showing demo');
        
        // Create and show demo modal
        const demoModal = document.createElement('div');
        demoModal.className = 'modal';
        demoModal.id = 'demoModal';
        demoModal.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h3>🎬 LLMGPT Demo</h3>
                    <button class="modal-close demo-close">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <div style="text-align: center; padding: 2rem;">
                        <div style="width: 100%; height: 300px; background: linear-gradient(135deg, var(--color-teal-500), var(--color-teal-300)); border-radius: 12px; display: flex; align-items: center; justify-content: center; margin-bottom: 1rem;">
                            <div style="color: white; text-align: center;">
                                <i class="fas fa-play-circle" style="font-size: 4rem; margin-bottom: 1rem;"></i>
                                <h3>Interactive Demo</h3>
                                <p>Experience AI-powered interview preparation</p>
                            </div>
                        </div>
                        <p>🤖 Real-time AI coaching and feedback<br>
                        📊 Advanced emotion and performance analysis<br>
                        🔐 Complete authentication system<br>
                        🌐 Full backend integration<br>
                        📈 Progress tracking with gamification</p>
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn btn--outline demo-close">Close</button>
                    <button class="btn btn--primary demo-try-now">
                        <i class="fas fa-rocket"></i>
                        Try It Now
                    </button>
                </div>
            </div>
        `;
        
        document.body.appendChild(demoModal);

        // Event listeners for demo modal
        demoModal.querySelectorAll('.demo-close').forEach(btn => {
            btn.addEventListener('click', () => {
                demoModal.remove();
                document.body.style.overflow = '';
            });
        });

        demoModal.querySelector('.demo-try-now').addEventListener('click', () => {
            this.handleStartJourney();
            demoModal.remove();
            document.body.style.overflow = '';
        });

        demoModal.addEventListener('click', (e) => {
            if (e.target === demoModal) {
                demoModal.remove();
                document.body.style.overflow = '';
            }
        });
    }

    // Connection Status
    updateConnectionStatus(status) {
        this.state.connectionStatus = status;
        
        const statusIndicator = document.getElementById('statusIndicator');
        const statusText = document.getElementById('statusText');

        if (statusIndicator && statusText) {
            statusIndicator.className = `status-indicator ${status}`;
            
            switch (status) {
                case 'online':
                    statusText.textContent = 'Connected';
                    break;
                case 'offline':
                    statusText.textContent = 'Offline (Demo Mode)';
                    break;
                case 'connecting':
                    statusText.textContent = 'Connecting...';
                    break;
            }
        }
    }

    updateAuthUI() {
        const authMenu = document.getElementById('authMenu');
        const userMenu = document.getElementById('userMenu');
        const userName = document.getElementById('userName');
        const userInitials = document.getElementById('userInitials');
        const userProfileImg = document.getElementById('userProfileImg');

        if (this.state.isAuthenticated && this.state.currentUser) {
            if (authMenu) authMenu.classList.add('hidden');
            if (userMenu) userMenu.classList.remove('hidden');
            
            const user = this.state.currentUser;
            if (userName) userName.textContent = user.name || 'User';
            
            // Handle user avatar
            if (user.profilePicture) {
                if (userProfileImg) {
                    userProfileImg.src = user.profilePicture;
                    userProfileImg.classList.remove('hidden');
                }
                if (userInitials) userInitials.style.display = 'none';
            } else {
                const initials = user.name ? user.name.charAt(0).toUpperCase() : 'U';
                if (userInitials) {
                    userInitials.textContent = initials;
                    userInitials.style.display = 'flex';
                }
                if (userProfileImg) userProfileImg.classList.add('hidden');
            }
        } else {
            if (authMenu) authMenu.classList.remove('hidden');
            if (userMenu) userMenu.classList.add('hidden');
        }
    }

    // Theme Management
    initializeTheme() {
        const savedTheme = localStorage.getItem('llmgpt_theme') || 'light';
        this.setTheme(savedTheme);
    }

    toggleTheme() {
        const currentTheme = this.getCurrentTheme();
        const newTheme = currentTheme === 'light' ? 'dark' : 'light';
        this.setTheme(newTheme);
        this.showNotification(`Switched to ${newTheme} mode!`, 'success');
    }

    setTheme(theme) {
        document.documentElement.setAttribute('data-color-scheme', theme);
        localStorage.setItem('llmgpt_theme', theme);
        
        const themeToggle = document.getElementById('themeToggle');
        if (themeToggle) {
            const icon = themeToggle.querySelector('i');
            if (icon) {
                icon.className = theme === 'light' ? 'fas fa-moon' : 'fas fa-sun';
            }
        }
    }

    getCurrentTheme() {
        return document.documentElement.getAttribute('data-color-scheme') || 'light';
    }

    // Notification System
    showNotification(message, type = 'info') {
        console.log(`📢 Notification (${type}):`, message);
        const container = document.getElementById('notificationContainer') || this.createNotificationContainer();

        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.innerHTML = `
            <div class="notification-content">
                <span>${message}</span>
                <button class="notification-close">
                    <i class="fas fa-times"></i>
                </button>
            </div>
        `;

        container.appendChild(notification);

        const closeBtn = notification.querySelector('.notification-close');
        closeBtn?.addEventListener('click', () => {
            notification.style.animation = 'slideOutRight 0.3s ease-in';
            setTimeout(() => notification.remove(), 300);
        });

        setTimeout(() => {
            if (notification.parentNode) {
                notification.style.animation = 'slideOutRight 0.3s ease-in';
                setTimeout(() => notification.remove(), 300);
            }
        }, 4000);
    }

    createNotificationContainer() {
        const container = document.createElement('div');
        container.id = 'notificationContainer';
        container.className = 'notification-container';
        document.body.appendChild(container);
        return container;
    }

    showLoading(message = 'Loading...') {
        const overlay = document.getElementById('loadingOverlay');
        const text = document.getElementById('loadingText');
        
        if (text) text.textContent = message;
        if (overlay) overlay.classList.remove('hidden');
    }

    hideLoading() {
        const overlay = document.getElementById('loadingOverlay');
        if (overlay) overlay.classList.add('hidden');
    }

    // Data Loading Methods
    async loadUserData() {
        try {
            if (this.state.backendConnected) {
                const response = await axios.get('/api/users/profile');
                this.state.userStats = response.data.stats;
            } else {
                // Demo data
                this.state.userStats = {
                    level: this.state.currentUser?.level || 1,
                    xpPoints: this.state.currentUser?.xpPoints || 0,
                    successRate: 85,
                    interviewsCompleted: 12,
                    badgesEarned: 3,
                    totalTime: 450
                };
            }
            
            this.updateStatsUI();
            await this.loadAnalyticsData();
            
        } catch (error) {
            console.log('User data loading error:', error);
        }
    }

    updateStatsUI() {
        const stats = this.state.userStats;
        
        // Update welcome message
        const welcomeMessage = document.getElementById('welcomeMessage');
        if (welcomeMessage && this.state.currentUser) {
            welcomeMessage.innerHTML = `Welcome back, ${this.state.currentUser.name}! <span class="wave">👋</span>`;
        }

        // Update level info
        const levelNumber = document.getElementById('levelNumber');
        const userLevel = document.getElementById('userLevel');
        
        if (levelNumber) levelNumber.textContent = stats.level;
        if (userLevel) {
            const levelName = this.getLevelName(stats.level);
            userLevel.textContent = `Level ${stats.level} ${levelName} • ${stats.xpPoints} XP Points`;
        }

        // Update XP bar
        const xpFill = document.getElementById('xpFill');
        const xpText = document.getElementById('xpText');
        
        const xpForCurrentLevel = (stats.level - 1) * 500;
        const xpForNextLevel = stats.level * 500;
        const currentLevelXP = stats.xpPoints - xpForCurrentLevel;
        const xpNeeded = xpForNextLevel - xpForCurrentLevel;
        const xpPercentage = Math.max(0, Math.min(100, (currentLevelXP / xpNeeded) * 100));

        if (xpFill) xpFill.style.width = `${xpPercentage}%`;
        if (xpText) xpText.textContent = `${xpForNextLevel - stats.xpPoints} XP to Level ${stats.level + 1}`;

        // Update stat cards
        const elements = {
            successRate: `${stats.successRate}%`,
            interviewsCompleted: stats.interviewsCompleted,
            badgesEarned: stats.badgesEarned,
            totalTime: `${Math.floor(stats.totalTime / 60)}h`
        };

        Object.entries(elements).forEach(([id, value]) => {
            const element = document.getElementById(id);
            if (element) element.textContent = value;
        });
    }

    getLevelName(level) {
        if (level < 3) return 'Beginner';
        if (level < 6) return 'Intermediate';
        if (level < 10) return 'Advanced';
        return 'Expert';
    }

    async loadAnalyticsData() {
        try {
            const demoAnalytics = {
                labels: ['Week 1', 'Week 2', 'Week 3', 'Week 4'],
                performance: [65, 72, 78, 85],
                confidence: [60, 68, 75, 82],
                technical: [70, 75, 80, 83]
            };
            
            this.updatePerformanceChart(demoAnalytics);
        } catch (error) {
            console.log('Analytics loading error:', error);
        }
    }

    updatePerformanceChart(data) {
        const ctx = document.getElementById('performanceChart');
        if (!ctx) return;

        if (this.charts.performanceChart) {
            this.charts.performanceChart.destroy();
        }

        const chartData = {
            labels: data.labels || ['Week 1', 'Week 2', 'Week 3', 'Week 4'],
            datasets: [{
                label: 'Interview Performance',
                data: data.performance || [0, 0, 0, 0],
                borderColor: '#1FB8CD',
                backgroundColor: 'rgba(31, 184, 205, 0.1)',
                tension: 0.4,
                fill: true
            }, {
                label: 'Confidence Level',
                data: data.confidence || [0, 0, 0, 0],
                borderColor: '#FFC185',
                backgroundColor: 'rgba(255, 193, 133, 0.1)',
                tension: 0.4,
                fill: true
            }, {
                label: 'Technical Skills',
                data: data.technical || [0, 0, 0, 0],
                borderColor: '#B4413C',
                backgroundColor: 'rgba(180, 65, 60, 0.1)',
                tension: 0.4,
                fill: true
            }]
        };

        const config = {
            type: 'line',
            data: chartData,
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'top',
                        labels: {
                            color: this.getCurrentTheme() === 'dark' ? '#f5f5f5' : '#134252'
                        }
                    },
                    title: {
                        display: true,
                        text: `Performance Analytics ${this.state.backendConnected ? '(Live Data)' : '(Demo Data)'}`,
                        color: this.getCurrentTheme() === 'dark' ? '#f5f5f5' : '#134252'
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        max: 100,
                        ticks: {
                            color: this.getCurrentTheme() === 'dark' ? '#a7a9a9' : '#626c7c'
                        },
                        grid: {
                            color: this.getCurrentTheme() === 'dark' ? 'rgba(167, 169, 169, 0.1)' : 'rgba(94, 82, 64, 0.1)'
                        }
                    },
                    x: {
                        ticks: {
                            color: this.getCurrentTheme() === 'dark' ? '#a7a9a9' : '#626c7c'
                        },
                        grid: {
                            color: this.getCurrentTheme() === 'dark' ? 'rgba(167, 169, 169, 0.1)' : 'rgba(94, 82, 64, 0.1)'
                        }
                    }
                }
            }
        };

        this.charts.performanceChart = new Chart(ctx, config);
    }

    // Keep all other existing methods (file upload, chat, etc.)
    setupFileUpload() {
        const uploadArea = document.getElementById('uploadArea');
        const fileInput = document.getElementById('resumeUpload');

        if (!uploadArea || !fileInput) return;

        uploadArea.addEventListener('click', () => fileInput.click());

        uploadArea.addEventListener('dragover', (e) => {
            e.preventDefault();
            uploadArea.classList.add('dragover');
        });

        uploadArea.addEventListener('dragleave', () => {
            uploadArea.classList.remove('dragover');
        });

        uploadArea.addEventListener('drop', (e) => {
            e.preventDefault();
            uploadArea.classList.remove('dragover');
            
            const files = e.dataTransfer.files;
            if (files.length > 0) {
                this.handleFileUpload(files[0]);
            }
        });

        fileInput.addEventListener('change', (e) => {
            if (e.target.files.length > 0) {
                this.handleFileUpload(e.target.files[0]);
            }
        });
    }

    async handleFileUpload(file) {
        if (!this.state.isAuthenticated) {
            this.showAuthModal('login');
            return;
        }

        const allowedTypes = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
        if (!allowedTypes.includes(file.type)) {
            this.showNotification('Please upload a PDF or Word document.', 'error');
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            this.showNotification('File size must be less than 5MB.', 'error');
            return;
        }

        const uploadStatus = document.getElementById('uploadStatus');
        const progressFill = document.getElementById('progressFill');
        const uploadProgress = document.getElementById('uploadProgress');

        if (uploadStatus) uploadStatus.classList.remove('hidden');
        
        try {
            if (this.state.backendConnected) {
                const formData = new FormData();
                formData.append('resume', file);

                await axios.post('/api/resumes/upload', formData, {
                    headers: { 'Content-Type': 'multipart/form-data' },
                    onUploadProgress: (progressEvent) => {
                        const progress = Math.round((progressEvent.loaded * 100) / progressEvent.total);
                        if (progressFill) progressFill.style.width = `${progress}%`;
                        if (uploadProgress) uploadProgress.textContent = `${progress}%`;
                    }
                });
            } else {
                // Simulate upload progress
                let progress = 0;
                const progressInterval = setInterval(() => {
                    progress += Math.random() * 20;
                    if (progress > 100) progress = 100;
                    
                    if (progressFill) progressFill.style.width = `${progress}%`;
                    if (uploadProgress) uploadProgress.textContent = `${Math.round(progress)}%`;
                    
                    if (progress >= 100) {
                        clearInterval(progressInterval);
                    }
                }, 200);
            }

            this.showNotification('Resume uploaded and analyzed successfully! 📋', 'success');
            
        } catch (error) {
            console.error('File upload error:', error);
            this.showNotification('Upload failed. Please try again.', 'error');
        } finally {
            setTimeout(() => {
                if (uploadStatus) uploadStatus.classList.add('hidden');
                if (progressFill) progressFill.style.width = '0%';
                if (uploadProgress) uploadProgress.textContent = '0%';
            }, 2000);
        }
    }

    async sendChatMessage() {
        const chatInput = document.getElementById('chatInput');
        const message = chatInput?.value.trim();
        
        if (!message) return;
        if (!this.state.isAuthenticated) {
            this.showAuthModal('login');
            return;
        }

        this.addChatMessage(message, 'user');
        if (chatInput) chatInput.value = '';

        setTimeout(() => {
            const responses = [
                "That's a great question! Let me help you with that.",
                "Based on your interview history, I'd suggest focusing on your technical skills.",
                "Remember to use the STAR method when answering behavioral questions.",
                "Your confidence has improved significantly since your last session!",
                "Let's practice some common interview scenarios together."
            ];
            
            const randomResponse = responses[Math.floor(Math.random() * responses.length)];
            this.addChatMessage(randomResponse, 'ai');
        }, 1000);
    }

    addChatMessage(message, sender) {
        const chatMessages = document.getElementById('chatMessages');
        if (!chatMessages) return;

        const messageElement = document.createElement('div');
        messageElement.className = `chat-message ${sender}-message`;
        messageElement.innerHTML = `
            <div class="message-avatar">
                <i class="fas fa-${sender === 'user' ? 'user' : 'robot'}"></i>
            </div>
            <div class="message-content">
                <p>${message}</p>
            </div>
        `;

        chatMessages.appendChild(messageElement);
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }

    async startInterviewPractice() {
        if (!this.state.isAuthenticated) {
            this.showAuthModal('login');
            return;
        }
        
        const modal = document.getElementById('interviewModal');
        if (modal) {
            modal.classList.remove('hidden');
            document.body.style.overflow = 'hidden';
        }
    }

    async beginInterview() {
        const type = document.getElementById('interviewType')?.value || 'technical';
        const difficulty = document.getElementById('difficultyLevel')?.value || 'intermediate';
        const duration = document.getElementById('duration')?.value || '30';

        this.showLoading('Starting interview session...');
        
        await new Promise(resolve => setTimeout(resolve, 2000));
        
        this.closeModal('interviewModal');
        this.hideLoading();
        
        this.showNotification(`Starting ${type} interview (${difficulty} level) for ${duration} minutes! 🎯`, 'success');
    }

    async joinLiveSession() {
        if (!this.state.isAuthenticated) {
            this.showAuthModal('login');
            return;
        }

        this.showNotification('Joining live session... 🔴', 'info');
        
        setTimeout(() => {
            this.showNotification('Connected to live interview session!', 'success');
            
            const sessionIndicator = document.getElementById('sessionIndicator');
            const sessionStatus = document.getElementById('sessionStatus');
            
            if (sessionIndicator) sessionIndicator.classList.add('active');
            if (sessionStatus) sessionStatus.textContent = 'Live Session Active';
        }, 2000);
    }

    handleKeyboard(e) {
        if (e.key === 'Escape') {
            // Close any open modals
            document.querySelectorAll('.modal:not(.hidden)').forEach(modal => {
                this.closeModal(modal.id);
            });
        }
    }

    initializeUI() {
        console.log('🎨 UI initialized');
    }

    async connectWebSocket() {
        console.log('🔌 WebSocket connection simulated');
    }

    disconnectWebSocket() {
        console.log('🔌 WebSocket disconnected');
    }

    cleanup() {
        this.disconnectWebSocket();
        
        Object.values(this.charts).forEach(chart => {
            if (chart) chart.destroy();
        });
    }
}

// Initialize the application when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    console.log('🚀 DOM loaded, starting LLMGPT Interview Assistant...');
    window.llmgptApp = new LLMGPTApp();
    window.llmgptApp.init().catch(console.error);
});

// Handle browser navigation
window.addEventListener('popstate', () => {
    if (window.location.hash === '#dashboard') {
        window.llmgptApp?.showDashboard();
    } else {
        window.llmgptApp?.showHero();
    }
});

// Global error handling
window.addEventListener('error', (e) => {
    console.error('Global error:', e.error);
    if (window.llmgptApp) {
        window.llmgptApp.showNotification('An error occurred. Please refresh if needed.', 'error');
    }
});

console.log('✅ LLMGPT Interview Assistant JavaScript loaded successfully');