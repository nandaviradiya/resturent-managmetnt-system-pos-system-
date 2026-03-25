const express = require('express');
const router = express.Router();
const db = require('../db/database');
const { authenticate } = require('../middleware/auth');

// Get all products
router.get('/products', authenticate, (req, res) => {
    try {
        const { low_stock } = req.query;

        let sql = 'SELECT * FROM products ORDER BY category, name';

        if (low_stock === 'true') {
            sql = 'SELECT * FROM products WHERE stock_quantity <= reorder_level ORDER BY stock_quantity ASC';
        }

        const products = db.all(sql);

        res.json({
            success: true,
            data: products
        });
    } catch (error) {
        console.error('Get products error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch products'
        });
    }
});

// Update product (including price)
router.put('/products/:id', authenticate, (req, res) => {
    try {
        const { id } = req.params;
        const { price, name, stock_quantity, reorder_level } = req.body;

        // Only admin and manager can update prices
        if (price !== undefined && !['admin', 'manager'].includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                error: 'Only Admin and Manager can update prices'
            });
        }

        // Build update query dynamically
        const updates = [];
        const values = [];

        if (price !== undefined) {
            updates.push('price = ?');
            values.push(price);
        }
        if (name !== undefined) {
            updates.push('name = ?');
            values.push(name);
        }
        if (stock_quantity !== undefined) {
            updates.push('stock_quantity = ?');
            values.push(stock_quantity);
        }
        if (reorder_level !== undefined) {
            updates.push('reorder_level = ?');
            values.push(reorder_level);
        }

        if (updates.length === 0) {
            return res.status(400).json({
                success: false,
                error: 'No fields to update'
            });
        }

        updates.push('updated_at = datetime("now")');
        values.push(id);

        const sql = `UPDATE products SET ${updates.join(', ')} WHERE id = ?`;
        db.run(sql, values);

        const updatedProduct = db.get('SELECT * FROM products WHERE id = ?', [id]);

        res.json({
            success: true,
            data: updatedProduct
        });
    } catch (error) {
        console.error('Update product error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to update product'
        });
    }
});

// Add new product/menu item
router.post('/products', authenticate, (req, res) => {
    try {
        // Only admin and manager can add new products
        if (!['admin', 'manager'].includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                error: 'Only Admin and Manager can add new menu items'
            });
        }

        const { name, sku, barcode, category, price, cost, stock_quantity, unit, is_weight_based, reorder_level } = req.body;

        // Validation
        if (!name || !sku || !category || price === undefined) {
            return res.status(400).json({
                success: false,
                error: 'Name, SKU, category, and price are required'
            });
        }

        // Check if SKU already exists
        const existing = db.get('SELECT id FROM products WHERE sku = ?', [sku]);
        if (existing) {
            return res.status(400).json({
                success: false,
                error: 'SKU already exists'
            });
        }

        const { v4: uuidv4 } = require('uuid');
        const productId = uuidv4();

        db.run(
            `INSERT INTO products (id, name, sku, barcode, category, price, cost, stock_quantity, unit, is_weight_based, reorder_level, sync_status)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                productId,
                name,
                sku,
                barcode || null,
                category,
                price,
                cost || 0,
                stock_quantity || 0,
                unit || 'pcs',
                is_weight_based || 0,
                reorder_level || 10,
                'pending'
            ]
        );

        const newProduct = db.get('SELECT * FROM products WHERE id = ?', [productId]);

        res.status(201).json({
            success: true,
            data: newProduct
        });
    } catch (error) {
        console.error('Add product error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to add product'
        });
    }
});

// Delete product
router.delete('/products/:id', authenticate, (req, res) => {
    try {
        const { id } = req.params;
        
        // Only admin and manager can delete products
        if (!['admin', 'manager'].includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                error: 'Only Admin and Manager can delete menu items'
            });
        }

        // Check if product exists
        const product = db.get('SELECT * FROM products WHERE id = ?', [id]);
        if (!product) {
            return res.status(404).json({
                success: false,
                error: 'Product not found'
            });
        }

        // Check if product is in any active orders
        const inOrders = db.get('SELECT COUNT(*) as count FROM order_items WHERE product_id = ?', [id]);
        if (inOrders.count > 0) {
            return res.status(400).json({
                success: false,
                error: 'Cannot delete product that is part of existing orders'
            });
        }

        db.run('DELETE FROM products WHERE id = ?', [id]);

        res.json({
            success: true,
            message: 'Product deleted successfully'
        });
    } catch (error) {
        console.error('Delete product error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to delete product'
        });
    }
});

// Get product by ID
router.get('/products/:id', authenticate, (req, res) => {
    try {
        const { id } = req.params;
        const product = db.get('SELECT * FROM products WHERE id = ?', [id]);
        
        if (!product) {
            return res.status(404).json({
                success: false,
                error: 'Product not found'
            });
        }

        res.json({
            success: true,
            data: product
        });
    } catch (error) {
        console.error('Get product error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch product'
        });
    }
});

// Get menu items (Food and Beverage only)
router.get('/menu-items', authenticate, (req, res) => {
    try {
        const products = db.all("SELECT * FROM products WHERE category IN ('Food', 'Beverage') ORDER BY category, name");
        
        res.json({
            success: true,
            data: products
        });
    } catch (error) {
        console.error('Get menu items error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch menu items'
        });
    }
});

// Adjust stock
router.post('/products/:id/adjust', authenticate, (req, res) => {
    try {
        const { id } = req.params;
        const { type, quantity, reason } = req.body;

        if (!['in', 'out', 'adjustment'].includes(type)) {
            return res.status(400).json({
                success: false,
                error: 'Invalid transaction type'
            });
        }

        const product = db.get('SELECT * FROM products WHERE id = ?', [id]);

        if (!product) {
            return res.status(404).json({
                success: false,
                error: 'Product not found'
            });
        }

        let newQuantity = product.stock_quantity;

        if (type === 'in') {
            newQuantity += quantity;
        } else if (type === 'out') {
            newQuantity -= quantity;
        } else {
            newQuantity = quantity;
        }

        if (newQuantity < 0) {
            return res.status(400).json({
                success: false,
                error: 'Insufficient stock'
            });
        }

        db.run('UPDATE products SET stock_quantity = ?, updated_at = datetime("now") WHERE id = ?', [newQuantity, id]);

        const { v4: uuidv4 } = require('uuid');
        db.run(
            `INSERT INTO inventory_transactions (id, product_id, type, quantity, reason, user_id)
       VALUES (?, ?, ?, ?, ?, ?)`,
            [uuidv4(), id, type, quantity, reason, req.user.id]
        );

        const updatedProduct = db.get('SELECT * FROM products WHERE id = ?', [id]);

        res.json({
            success: true,
            data: updatedProduct
        });
    } catch (error) {
        console.error('Stock adjustment error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to adjust stock'
        });
    }
});

module.exports = router;
