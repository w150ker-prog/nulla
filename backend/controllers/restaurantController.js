const Restaurant = require('../models/restaurant');
const { geocodeAddress } = require('../utils/geo');
const MenuItem = require('../models/menuItem');
// POST /api/restaurants  (solo restaurant_owner)
exports.createRestaurant = async (req, res) => {
    try {
        const { name, address, phone, vatNumber } = req.body;

        let location;
        try {
            location = await geocodeAddress(address);
        } catch (error) {
            return res.status(400).json({ success: false, message: 'Indirizzo del ristorante non valido o non trovato su OpenStreetMap' });
        }

        const photo = req.file
        ? `/uploads/restaurants/${req.file.filename}`
        : (req.body.photoUrl ? req.body.photoUrl.trim() : null);

        const restaurant = await Restaurant.create({
            name, address, phone, vatNumber,
            owner: req.user._id,
            location,
            photo,
        });

        res.status(201).json({ success: true, restaurant });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(400).json({ success: false, message: 'Partita IVA già registrata' });
        }
        res.status(400).json({ success: false, message: error.message });
    }
};

// GET /api/restaurants  (pubblica — ricerca per nome/luogo)
exports.getRestaurants = async (req, res) => {
    try {
        const { name, address, q } = req.query;
        const filter = {};

        if (q) {
            // Ricerca generica: la query testuale può corrispondere sia al nome sia all'indirizzo
            filter.$or = [
                { name: { $regex: q, $options: 'i' } },
                { address: { $regex: q, $options: 'i' } }
            ];
        } else {
            if (name) filter.name = { $regex: name, $options: 'i' };
            if (address) filter.address = { $regex: address, $options: 'i' };
        }

        const restaurants = await Restaurant.find(filter);
        res.status(200).json({ success: true, count: restaurants.length, restaurants });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// GET /api/restaurants/:id  (pubblica)
exports.getRestaurant = async (req, res) => {
    try {
        const restaurant = await Restaurant.findById(req.params.id);
        if (!restaurant) {
            return res.status(404).json({ success: false, message: 'Ristorante non trovato' });
        }
        res.status(200).json({ success: true, restaurant });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// GET /api/restaurants/me  (restaurant_owner: il proprio ristorante)
exports.getMyRestaurants = async (req, res) => {
    try {
        const restaurants = await Restaurant.find({ owner: req.user._id }).sort({ createdAt: 1 });
        res.status(200).json({ success: true, count: restaurants.length, restaurants });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// PUT /api/restaurants/me  (solo il proprietario)
exports.updateRestaurant = async (req, res) => {
    try {
        const allowedFields = ['name', 'address', 'phone'];
        const updates = {};
        allowedFields.forEach((field) => {
            if (req.body[field] !== undefined) updates[field] = req.body[field];
        });

        if (req.body.removePhoto === 'true') {
            updates.photo = null;
        } else if (req.file) {
            updates.photo = `/uploads/restaurants/${req.file.filename}`;
        } else if (req.body.photoUrl !== undefined && req.body.photoUrl.trim() !== '') {
            updates.photo = req.body.photoUrl.trim();
        }


        const restaurant = await Restaurant.findOneAndUpdate(
            { _id: req.params.id, owner: req.user._id },
            updates,
            { returnDocument: 'after', runValidators: true }
        );

        if (!restaurant) {
            return res.status(404).json({ success: false, message: 'Ristorante non trovato o non di tua proprietà' });
        }

        res.status(200).json({ success: true, restaurant });
    } catch (error) {
        res.status(400).json({ success: false, message: error.message });
    }
};

// DELETE /api/restaurants/me  (solo il proprietario)
exports.deleteRestaurant = async (req, res) => {
    try {
        const restaurant = await Restaurant.findOneAndDelete({ _id: req.params.id, owner: req.user._id });
        if (!restaurant) {
            return res.status(404).json({ success: false, message: 'Ristorante non trovato o non di tua proprietà' });
        }
        res.status(200).json({ success: true, message: 'Ristorante eliminato' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// GET /api/restaurants/by-meal  (pubblica) - ristoranti che offrono un certo piatto
exports.getRestaurantsByMeal = async (req, res) => {
    try {
        const { name } = req.query;
        if (!name) {
            return res.status(400).json({ success: false, message: 'Specifica il nome del piatto da cercare' });
        }

        // Troviamo gli id distinti dei ristoranti che hanno quel piatto disponibile nel menu
        const matchingItems = await MenuItem.find({
            name: { $regex: name, $options: 'i' },
            available: true
        }).distinct('restaurant');

        const restaurants = await Restaurant.find({ _id: { $in: matchingItems } });
        res.status(200).json({ success: true, count: restaurants.length, restaurants });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};