const User = require('../models/user');
const generateToken = require('../utils/generateToken');
const Restaurant = require('../models/restaurant');
const MenuItem = require('../models/menuItem');
const Coupon = require('../models/coupon');
const Order = require('../models/order');

// POST /api/auth/register
exports.register = async (req, res) => {
    try {
        const { name,lastname, username, email, password, address, role, paymentMethod, preferences } = req.body;

        const user = await User.create({
            name, lastname, username, email, password, address, role, paymentMethod, preferences
        });

        const token = generateToken(user);

        res.status(201).json({
            success: true,
            token,
            user: { id: user._id, lastname: user.lastname, name: user.name, username: user.username, email: user.email, role: user.role }
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(400).json({ success: false, message: 'Username o email già in uso' });
        }
        res.status(400).json({ success: false, message: error.message });
    }
};

// POST /api/auth/login
exports.login = async (req, res) => {
    try {
        const { password } = req.body;
        const email = (req.body.email || '').trim().toLowerCase();

        if (!email || !password) {
            return res.status(400).json({ success: false, message: 'Email e password sono obbligatorie' });
        }

        const user = await User.findOne({ email }).select('+password');

        if (!user || !(await user.matchPassword(password))) {
            return res.status(401).json({ success: false, message: 'Credenziali non valide' });
        }

        const token = generateToken(user);

        res.status(200).json({
            success: true,
            token,
            user: { id: user._id, lastname: user.lastname, name: user.name, username: user.username, email: user.email, role: user.role }
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// GET /api/auth/me
exports.getMe = async (req, res) => {
    res.status(200).json({ success: true, user: req.user });
};

// PUT /api/auth/me
exports.updateMe = async (req, res) => {
    try {
        const allowedFields = ['name', 'lastname', 'address', 'paymentMethod', 'preferences'];
        const updates = {};
        allowedFields.forEach((field) => {
            if (req.body[field] !== undefined) updates[field] = req.body[field];
        });

        const user = await User.findByIdAndUpdate(req.user._id, updates, {
            returnDocument: 'after',
            runValidators: true
        });

        res.status(200).json({ success: true, user });
    } catch (error) {
        res.status(400).json({ success: false, message: error.message });
    }
};

// PUT /api/auth/me/password
exports.updatePassword = async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;
        const user = await User.findById(req.user._id).select('+password');

        if (!(await user.matchPassword(currentPassword))) {
            return res.status(401).json({ success: false, message: 'Password attuale non corretta' });
        }

        user.password = newPassword; // l'hook pre('save') fa l'hashing
        await user.save();

        res.status(200).json({ success: true, message: 'Password aggiornata' });
    } catch (error) {
        res.status(400).json({ success: false, message: error.message });
    }
};

// DELETE /api/auth/me
exports.deleteMe = async (req, res) => {
    try {
        // Se è un ristoratore, eliminiamo a cascata tutto ciò che appartiene ai suoi ristoranti:
        // altrimenti resterebbero ristoranti "orfani" ancora visibili/ordinabili senza proprietario.
        if (req.user.role === 'restaurant_owner') {
            const restaurants = await Restaurant.find({ owner: req.user._id });
            const restaurantIds = restaurants.map((r) => r._id);

            await MenuItem.deleteMany({ restaurant: { $in: restaurantIds } });
            await Coupon.deleteMany({ restaurant: { $in: restaurantIds } });
            await Order.deleteMany({ restaurant: { $in: restaurantIds } });
            await Restaurant.deleteMany({ owner: req.user._id });
        }

        await User.findByIdAndDelete(req.user._id);
        res.status(200).json({ success: true, message: 'Account eliminato' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};