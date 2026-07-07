const Coupon = require('../models/coupon');
const Restaurant = require('../models/restaurant');

const getOwnedRestaurant = async (userId) => {
    return await Restaurant.findOne({ owner: userId });
};

// POST /api/coupons  (restaurant_owner)
exports.createCoupon = async (req, res) => {
    try {
        const { code, discountPercent, maxUses, expiresAt, restaurantId } = req.body;

        const restaurant = await Restaurant.findOne({ _id: restaurantId, owner: req.user._id });
        if (!restaurant) {
            return res.status(404).json({ success: false, message: 'Ristorante non trovato o non di tua proprietà' });
        }

        const coupon = await Coupon.create({
            code,
            restaurant: restaurant._id,
            discountPercent,
            maxUses: maxUses || null,
            expiresAt: expiresAt || null
        });

        res.status(201).json({ success: true, coupon });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(400).json({ success: false, message: 'Hai già un codice sconto con questo nome per questo ristorante' });
        }
        res.status(400).json({ success: false, message: error.message });
    }
};

// GET /api/coupons/me  (restaurant_owner) - i propri codici sconto
exports.getMyCoupons = async (req, res) => {
    try {
        const { restaurantId } = req.query;
        if (!restaurantId) {
            return res.status(400).json({ success: false, message: 'Specifica il ristorante (restaurantId)' });
        }

        const restaurant = await Restaurant.findOne({ _id: restaurantId, owner: req.user._id });
        if (!restaurant) {
            return res.status(404).json({ success: false, message: 'Ristorante non trovato o non di tua proprietà' });
        }

        const coupons = await Coupon.find({ restaurant: restaurant._id }).sort({ createdAt: -1 });
        res.status(200).json({ success: true, coupons });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// PUT /api/coupons/:id/toggle  (restaurant_owner) - attiva/disattiva senza cancellare
exports.toggleCoupon = async (req, res) => {
    try {
        const coupon = await Coupon.findById(req.params.id);
        if (!coupon) {
            return res.status(404).json({ success: false, message: 'Codice sconto non trovato' });
        }

        const restaurant = await Restaurant.findOne({ _id: coupon.restaurant, owner: req.user._id });
        if (!restaurant) {
            return res.status(403).json({ success: false, message: 'Non hai i permessi su questo codice sconto' });
        }

        coupon.active = !coupon.active;
        await coupon.save();
        res.status(200).json({ success: true, coupon });
    } catch (error) {
        res.status(400).json({ success: false, message: error.message });
    }
};

// DELETE /api/coupons/:id  (restaurant_owner)
exports.deleteCoupon = async (req, res) => {
    try {
        const coupon = await Coupon.findById(req.params.id);
        if (!coupon) {
            return res.status(404).json({ success: false, message: 'Codice sconto non trovato' });
        }

        const restaurant = await Restaurant.findOne({ _id: coupon.restaurant, owner: req.user._id });
        if (!restaurant) {
            return res.status(403).json({ success: false, message: 'Non hai i permessi su questo codice sconto' });
        }

        await Coupon.findByIdAndDelete(req.params.id);
        res.status(200).json({ success: true, message: 'Codice sconto eliminato' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// GET /api/coupons/validate  (client) - verifica un codice PRIMA di confermare l'ordine
// query: ?code=SCONTO10&restaurantId=...
exports.validateCoupon = async (req, res) => {
    try {
        const { code, restaurantId } = req.query;
        if (!code || !restaurantId) {
            return res.status(400).json({ success: false, message: 'Codice e ristorante sono obbligatori' });
        }

        const coupon = await Coupon.findOne({
            code: code.trim().toUpperCase(),
            restaurant: restaurantId,
            active: true
        });

        if (!coupon) {
            return res.status(404).json({ success: false, message: 'Codice sconto non valido' });
        }
        if (coupon.expiresAt && coupon.expiresAt < new Date()) {
            return res.status(400).json({ success: false, message: 'Codice sconto scaduto' });
        }
        if (coupon.maxUses !== null && coupon.usedCount >= coupon.maxUses) {
            return res.status(400).json({ success: false, message: 'Codice sconto esaurito' });
        }

        res.status(200).json({ success: true, discountPercent: coupon.discountPercent });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};