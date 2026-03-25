const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const dbManager = require('../db/database');

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';
const JWT_EXPIRES_IN = '24h';

// Middleware to verify JWT token
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ success: false, error: 'Access token required' });
    }

    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) {
            return res.status(403).json({ success: false, error: 'Invalid or expired token' });
        }
        req.user = user;
        next();
    });
};

// Login
router.post('/login', async (req, res) => {
    try {
        const { username, password } = req.body;

        if (!username || !password) {
            return res.status(400).json({
                success: false,
                error: 'Username and password are required'
            });
        }

        // Get user from database
        const user = dbManager.get(
            'SELECT * FROM users WHERE username = ?',
            [username]
        );

        if (!user) {
            return res.status(401).json({
                success: false,
                error: 'Invalid credentials'
            });
        }

        // Verify password
        const isValidPassword = await bcrypt.compare(password, user.password_hash);

        if (!isValidPassword) {
            return res.status(401).json({
                success: false,
                error: 'Invalid credentials'
            });
        }

        // Generate JWT token
        const token = jwt.sign(
            {
                id: user.id,
                username: user.username,
                role: user.role
            },
            JWT_SECRET,
            { expiresIn: JWT_EXPIRES_IN }
        );

        // Remove password hash from response
        const { password_hash, ...userWithoutPassword } = user;

        res.json({
            success: true,
            data: {
                token,
                user: userWithoutPassword
            }
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({
            success: false,
            error: 'Login failed'
        });
    }
});

// Verify token
router.get('/verify', authenticateToken, (req, res) => {
    const user = dbManager.get(
        'SELECT id, username, role, full_name, created_at FROM users WHERE id = ?',
        [req.user.id]
    );

    if (!user) {
        return res.status(404).json({
            success: false,
            error: 'User not found'
        });
    }

    res.json({
        success: true,
        data: { user }
    });
});

// Logout (client-side token removal, but we can log it)
router.post('/logout', authenticateToken, (req, res) => {
    // In a production system, you might want to blacklist the token
    res.json({
        success: true,
        message: 'Logged out successfully'
    });
});

// Get all users (admin only)
router.get('/users', authenticateToken, (req, res) => {
    if (req.user.role !== 'admin') {
        return res.status(403).json({
            success: false,
            error: 'Admin access required'
        });
    }

    const users = dbManager.all(
        'SELECT id, username, role, full_name, created_at, updated_at FROM users'
    );

    res.json({
        success: true,
        data: users
    });
});

// Create user (admin only)
router.post('/users', authenticateToken, async (req, res) => {
    if (req.user.role !== 'admin') {
        return res.status(403).json({
            success: false,
            error: 'Admin access required'
        });
    }

    try {
        const { username, password, role, full_name } = req.body;

        if (!username || !password || !role || !full_name) {
            return res.status(400).json({
                success: false,
                error: 'All fields are required'
            });
        }

        // Check if username already exists
        const existingUser = dbManager.get(
            'SELECT id FROM users WHERE username = ?',
            [username]
        );

        if (existingUser) {
            return res.status(409).json({
                success: false,
                error: 'Username already exists'
            });
        }

        // Hash password
        const password_hash = await bcrypt.hash(password, 10);
        const id = uuidv4();

        // Insert user
        dbManager.run(
            `INSERT INTO users (id, username, password_hash, role, full_name) 
       VALUES (?, ?, ?, ?, ?)`,
            [id, username, password_hash, role, full_name]
        );

        res.status(201).json({
            success: true,
            data: { id, username, role, full_name }
        });
    } catch (error) {
        console.error('Create user error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to create user'
        });
    }
});

module.exports = router;
module.exports.authenticateToken = authenticateToken;
