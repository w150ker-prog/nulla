const express = require('express');
const router = express.Router();
const {
    createRestaurant,
    getRestaurants,
    getRestaurant,
    getMyRestaurants,
    updateRestaurant,
    deleteRestaurant,
    getRestaurantsByMeal
} = require('../controllers/restaurantController');
const { protect, authorize } = require('../middleware/auth');
const { uploadRestaurantPhoto } = require('../middleware/upload');


/**
 * @swagger
 * /restaurants/me:
 *   get:
 *     summary: Restituisce tutti i ristoranti di proprietà dell'utente loggato
 *     tags: [Restaurants]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Lista dei ristoranti di proprietà }
 */
router.get('/me', protect, authorize('restaurant_owner'), getMyRestaurants);

/**
 * @swagger
 * /restaurants/{id}:
 *   put:
 *     summary: Modifica un ristorante di proprietà dell'utente loggato (nome, indirizzo, telefono, foto)
 *     tags: [Restaurants]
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
 *               name: { type: string }
 *               address: { type: string }
 *               phone: { type: string }
 *               photoUrl: { type: string }
 *               photo: { type: string, format: binary }
 *     responses:
 *       200: { description: Ristorante aggiornato }
 *       404: { description: Ristorante non trovato o non di proprietà }
 */
router.put('/:id', protect, authorize('restaurant_owner'), uploadRestaurantPhoto.single('photo'), updateRestaurant);

/**
 * @swagger
 * /restaurants/{id}:
 *   delete:
 *     summary: Elimina un ristorante di proprietà dell'utente loggato
 *     tags: [Restaurants]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Ristorante eliminato }
 *       404: { description: Ristorante non trovato o non di proprietà }
 */
router.delete('/:id', protect, authorize('restaurant_owner'), deleteRestaurant);

/**
 * @swagger
 * /restaurants/by-meal:
 *   get:
 *     summary: Cerca i ristoranti che offrono un determinato piatto
 *     tags: [Restaurants]
 *     parameters:
 *       - in: query
 *         name: name
 *         required: true
 *         schema: { type: string }
 *         description: Nome (anche parziale) del piatto da cercare
 *     responses:
 *       200: { description: Lista dei ristoranti trovati }
 *       400: { description: Parametro name mancante }
 */
router.get('/by-meal', getRestaurantsByMeal);

/**
 * @swagger
 * /restaurants:
 *   get:
 *     summary: Ricerca pubblica dei ristoranti per nome e/o indirizzo
 *     tags: [Restaurants]
 *     parameters:
 *       - in: query
 *         name: name
 *         schema: { type: string }
 *       - in: query
 *         name: address
 *         schema: { type: string }
 *     responses:
 *       200: { description: Lista dei ristoranti }
 */
router.get('/', getRestaurants);

/**
 * @swagger
 * /restaurants/{id}:
 *   get:
 *     summary: Dettaglio di un ristorante
 *     tags: [Restaurants]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Ristorante trovato, include la foto se presente }
 *       404: { description: Ristorante non trovato }
 */
router.get('/:id', getRestaurant);

/**
 * @swagger
 * /restaurants:
 *   post:
 *     summary: Crea un nuovo ristorante (un ristoratore può averne più di uno)
 *     tags: [Restaurants]
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [name, address, phone, vatNumber]
 *             properties:
 *               name: { type: string }
 *               address: { type: string }
 *               phone: { type: string }
 *               vatNumber: { type: string }
 *               photoUrl: { type: string }
 *               photo: { type: string, format: binary }
 *     responses:
 *       201: { description: Ristorante creato, con coordinate geocodificate }
 *       400: { description: Dati non validi, partita IVA duplicata o indirizzo non geocodificabile }
 */
router.post('/', protect, authorize('restaurant_owner'), uploadRestaurantPhoto.single('photo'), createRestaurant);

module.exports = router;