const MenuItem = require('../models/menuItem');
const Meal = require('../models/meal');
const Restaurant = require('../models/restaurant');

// Helper: trova il ristorante di proprietà dell'utente loggato


// POST /api/menu  (restaurant_owner) - aggiunge un piatto dal catalogo Meal
exports.addFromCatalog = async (req, res) => {
    try {
        const { mealId, price, restaurantId } = req.body;

        const restaurant = await Restaurant.findOne({ _id: restaurantId, owner: req.user._id });
        if (!restaurant) {
            return res.status(404).json({ success: false, message: 'Ristorante non trovato o non di tua proprietà' });
        }

        const meal = await Meal.findById(mealId);
        if (!meal) {
            return res.status(404).json({ success: false, message: 'Piatto non trovato nel catalogo' });
        }

        const menuItem = await MenuItem.create({
            restaurant: restaurant._id,
            meal: meal._id,
            name: meal.strMeal,
            category: meal.strCategory,
            price,
            ingredients: meal.ingredients,
            photo: meal.strMealThumb,
            instructions: meal.strInstructions || null,
            isCustom: false
        });

        res.status(201).json({ success: true, menuItem });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(400).json({ success: false, message: 'Questo piatto è già nel tuo menu' });
        }
        res.status(400).json({ success: false, message: error.message });
    }
};

// POST /api/menu/custom  (restaurant_owner) - crea un piatto proprio, con foto (multipart/form-data)
exports.addCustom = async (req, res) => {
    try {
        const { name, category, price, ingredients, allergens, instructions, restaurantId } = req.body;
        const restaurant = await Restaurant.findOne({ _id: restaurantId, owner: req.user._id });
        if (!restaurant) {
            return res.status(404).json({ success: false, message: 'Ristorante non trovato o non di tua proprietà' });
        }

        const menuItem = await MenuItem.create({
            restaurant: restaurant._id,
            meal: null,
            name,
            category,
            price,
            ingredients: ingredients ? ingredients.split(',').map((i) => i.trim()) : [],
            allergens: allergens ? allergens.split(',').map((a) => a.trim()) : [],
            photo: req.file ? `/uploads/menu/${req.file.filename}` : null,
            instructions: instructions ? instructions.trim() : null,
            isCustom: true
        });

        res.status(201).json({ success: true, menuItem });
    } catch (error) {
        res.status(400).json({ success: false, message: error.message });
    }
};

// GET /api/menu/restaurant/:restaurantId  (pubblica) - menu di un ristorante
// GET /api/menu/restaurant/:restaurantId  (pubblica, ma il proprietario vede anche i piatti nascosti)
exports.getMenuByRestaurant = async (req, res) => {
    try {
        const { category, name, maxPrice, includeUnavailable } = req.query;
        const filter = { restaurant: req.params.restaurantId };

        // Il filtro "available: true" si applica sempre, TRANNE quando chi chiede
        // è autenticato, è il proprietario di questo stesso ristorante, e ha esplicitamente
        // richiesto includeUnavailable=true (caso: la dashboard del ristoratore).
        let isOwnerRequest = false;
        if (includeUnavailable === 'true' && req.user) {
            const restaurant = await Restaurant.findOne({ _id: req.params.restaurantId, owner: req.user._id });
            isOwnerRequest = !!restaurant;
        }

        if (!isOwnerRequest) {
            filter.available = true;
        }

        if (category) filter.category = { $regex: category, $options: 'i' };
        if (name) filter.name = { $regex: name, $options: 'i' };
        if (maxPrice) filter.price = { $lte: Number(maxPrice) };

        const menuItems = await MenuItem.find(filter);
        res.status(200).json({ success: true, count: menuItems.length, menuItems });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// PUT /api/menu/:id  (solo il proprietario del ristorante a cui appartiene il piatto)
exports.updateMenuItem = async (req, res) => {
    try {
        const menuItem = await MenuItem.findById(req.params.id);
        if (!menuItem) {
            return res.status(404).json({ success: false, message: 'Piatto non trovato' });
        }

        const restaurant = await Restaurant.findOne({ _id: menuItem.restaurant, owner: req.user._id });
        if (!restaurant) {
            return res.status(403).json({ success: false, message: 'Non hai i permessi su questo piatto' });
        }

        const allowedFields = ['price', 'available', 'category', 'name', 'ingredients', 'allergens', 'instructions'];        const updates = {};
        allowedFields.forEach((field) => {
            if (req.body[field] !== undefined) updates[field] = req.body[field];
        });
        if (req.file) updates.photo = `/uploads/menu/${req.file.filename}`;

        const updated = await MenuItem.findByIdAndUpdate(req.params.id, updates, { returnDocument: 'after', runValidators: true });        res.status(200).json({ success: true, menuItem: updated });
    } catch (error) {
        res.status(400).json({ success: false, message: error.message });
    }
};

// DELETE /api/menu/:id  (solo il proprietario)
exports.deleteMenuItem = async (req, res) => {
    try {
        const menuItem = await MenuItem.findById(req.params.id);
        if (!menuItem) {
            return res.status(404).json({ success: false, message: 'Piatto non trovato' });
        }

        const restaurant = await Restaurant.findOne({ _id: menuItem.restaurant, owner: req.user._id });
        if (!restaurant) {
            return res.status(403).json({ success: false, message: 'Non hai i permessi su questo piatto' });
        }

        await MenuItem.findByIdAndDelete(req.params.id);
        res.status(200).json({ success: true, message: 'Piatto rimosso dal menu' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// GET /api/menu/catalog  (pubblica) - lista piatti del catalogo Meal per la ricerca prima di aggiungerli
exports.searchCatalog = async (req, res) => {
    try {
        const { name, category, ingredient } = req.query;
        const filter = {};
        if (name) filter.strMeal = { $regex: name, $options: 'i' };
        if (category) filter.strCategory = { $regex: category, $options: 'i' };
        if (ingredient) filter.ingredients = { $regex: ingredient, $options: 'i' };

        const meals = await Meal.find(filter).limit(50);
        res.status(200).json({ success: true, count: meals.length, meals });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// GET /api/menu/search  (pubblica) - ricerca piatti per nome/ingrediente, con esclusione allergeni
exports.searchMenuItems = async (req, res) => {
    try {
        const { name, ingredient, excludeAllergens, category, maxPrice } = req.query;
        const filter = { available: true };

        if (name) filter.name = { $regex: name, $options: 'i' };
        if (category) filter.category = { $regex: category, $options: 'i' };
        if (maxPrice) filter.price = { $lte: Number(maxPrice) };
        if (ingredient) filter.ingredients = { $regex: ingredient, $options: 'i' };

        // excludeAllergens: lista separata da virgole di allergeni da NON avere nel piatto
        // es. excludeAllergens=glutine,lattosio -> esclude tutti i piatti che contengono anche solo uno di questi
        if (excludeAllergens) {
            const allergensToExclude = excludeAllergens.split(',').map((a) => a.trim());
            filter.allergens = { $nin: allergensToExclude };
        } 

        const menuItems = await MenuItem.find(filter).populate('restaurant', 'name address phone');
        res.status(200).json({ success: true, count: menuItems.length, menuItems });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};