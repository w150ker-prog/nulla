const express = require('express');
const router = express.Router();
const {
    addFromCatalog,
    addCustom,
    getMenuByRestaurant,
    updateMenuItem,
    deleteMenuItem,
    searchCatalog,
    searchMenuItems
} = require('../controllers/menuController');
const { protect, authorize, optionalAuth } = require('../middleware/auth');
const { uploadMenuPhoto } = require('../middleware/upload');
/**
 * @swagger
 * /menu/catalog:
 *   get:
 *     summary: Ricerca nel catalogo piatti (Meal) per nome, categoria o ingrediente
 *     tags: [Menu]
 *     parameters:
 *       - in: query
 *         name: name
 *         schema: { type: string }
 *       - in: query
 *         name: category
 *         schema: { type: string }
 *       - in: query
 *         name: ingredient
 *         schema: { type: string }
 *     responses:
 *       200: { description: Lista dei piatti trovati nel catalogo }
 */
router.get('/catalog', searchCatalog);

/**
 * @swagger
 * /menu/search:
 *   get:
 *     summary: Ricerca cross-ristorante nei menu attivi, per nome, ingrediente, categoria, prezzo o esclusione allergeni
 *     tags: [Menu]
 *     parameters:
 *       - in: query
 *         name: name
 *         schema: { type: string }
 *       - in: query
 *         name: ingredient
 *         schema: { type: string }
 *       - in: query
 *         name: category
 *         schema: { type: string }
 *       - in: query
 *         name: maxPrice
 *         schema: { type: number }
 *       - in: query
 *         name: excludeAllergens
 *         schema: { type: string }
 *         description: Lista di allergeni separati da virgola da escludere (es. glutine,lattosio)
 *     responses:
 *       200: { description: Lista dei piatti trovati, con ristorante associato }
 */
router.get('/search', searchMenuItems);

/**
 * @swagger
 * /menu/restaurant/{restaurantId}:
 *   get:
 *     summary: Menu pubblico di un ristorante, con filtri opzionali
 *     tags: [Menu]
 *     parameters:
 *       - in: path
 *         name: restaurantId
 *         required: true
 *         schema: { type: string }
 *       - in: query
 *         name: category
 *         schema: { type: string }
 *       - in: query
 *         name: name
 *         schema: { type: string }
 *       - in: query
 *         name: maxPrice
 *         schema: { type: number }
 *     responses:
 *       200: { description: Lista dei piatti disponibili nel menu del ristorante }
 */
router.get('/restaurant/:restaurantId', optionalAuth, getMenuByRestaurant);

/**
 * @swagger
 * /menu:
 *   post:
 *     summary: Aggiunge al menu di un proprio ristorante un piatto scelto dal catalogo Meal
 *     tags: [Menu]
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [mealId, price, restaurantId]
 *             properties:
 *               mealId: { type: string }
 *               price: { type: number }
 *               restaurantId: { type: string }
 *     responses:
 *       201: { description: Piatto aggiunto al menu }
 *       400: { description: Piatto già presente nel menu }
 *       404: { description: Ristorante non trovato o non di proprietà }
 */
router.post('/', protect, authorize('restaurant_owner'), addFromCatalog);

/**
 * @swagger
 * /menu/custom:
 *   post:
 *     summary: Crea un piatto personalizzato nel menu di un proprio ristorante, con foto caricata
 *     tags: [Menu]
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [name, price, restaurantId]
 *             properties:
 *               name: { type: string }
 *               category: { type: string }
 *               price: { type: number }
 *               ingredients: { type: string }
 *               allergens: { type: string }
 *               restaurantId: { type: string }
 *               photo: { type: string, format: binary }
 *     responses:
 *       201: { description: Piatto custom creato }
 *       404: { description: Ristorante non trovato o non di proprietà }
 */
router.post('/custom', protect, authorize('restaurant_owner'), uploadMenuPhoto.single('photo'), addCustom);

/**
 * @swagger
 * /menu/{id}:
 *   put:
 *     summary: Modifica un piatto del proprio menu (prezzo, disponibilità, foto, ecc.)
 *     tags: [Menu]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               price: { type: number }
 *               available: { type: boolean }
 *               category: { type: string }
 *               name: { type: string }
 *               ingredients: { type: string }
 *               allergens: { type: string }
 *               photo: { type: string, format: binary }
 *     responses:
 *       200: { description: Piatto aggiornato }
 *       404: { description: Piatto non trovato nel proprio menu }
 */
router.put('/:id', protect, authorize('restaurant_owner'), uploadMenuPhoto.single('photo'), updateMenuItem);

/**
 * @swagger
 * /menu/{id}:
 *   delete:
 *     summary: Rimuove un piatto dal proprio menu
 *     tags: [Menu]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Piatto rimosso }
 *       404: { description: Piatto non trovato nel proprio menu }
 */
router.delete('/:id', protect, authorize('restaurant_owner'), deleteMenuItem);
module.exports = router;