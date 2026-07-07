const express = require('express');
const router = express.Router();
const {
    createCoupon,
    getMyCoupons,
    toggleCoupon,
    deleteCoupon,
    validateCoupon
} = require('../controllers/couponController');
const { protect, authorize } = require('../middleware/auth');




/**
 * @swagger
 * /coupons/validate:
 *   get:
 *     summary: Verifica la validità di un codice sconto prima di confermare l'ordine
 *     tags: [Coupons]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: query
 *         name: code
 *         required: true
 *         schema: { type: string }
 *       - in: query
 *         name: restaurantId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Codice valido, restituisce la percentuale di sconto }
 *       400: { description: Codice scaduto o esaurito }
 *       404: { description: Codice non valido }
 */
router.get('/validate', protect, authorize('client'), validateCoupon);


/**
 * @swagger
 * /coupons:
 *   post:
 *     summary: Crea un codice sconto per un proprio ristorante
 *     tags: [Coupons]
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [code, discountPercent, restaurantId]
 *             properties:
 *               code: { type: string }
 *               discountPercent: { type: integer }
 *               maxUses: { type: integer }
 *               expiresAt: { type: string, format: date }
 *               restaurantId: { type: string }
 *     responses:
 *       201: { description: Codice sconto creato }
 *       404: { description: Ristorante non trovato o non di proprietà }
 */
router.post('/', protect, authorize('restaurant_owner'), createCoupon);

/**
 * @swagger
 * /coupons/me:
 *   get:
 *     summary: Elenco dei codici sconto di un proprio ristorante
 *     tags: [Coupons]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: query
 *         name: restaurantId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Lista codici sconto }
 *       404: { description: Ristorante non trovato o non di proprietà }
 */
router.get('/me', protect, authorize('restaurant_owner'), getMyCoupons);

/**
 * @swagger
 * /coupons/{id}/toggle:
 *   put:
 *     summary: Attiva o disattiva un codice sconto senza eliminarlo
 *     tags: [Coupons]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Stato del codice sconto invertito }
 *       403: { description: Non hai i permessi su questo codice sconto }
 */
router.put('/:id/toggle', protect, authorize('restaurant_owner'), toggleCoupon);

/**
 * @swagger
 * /coupons/{id}:
 *   delete:
 *     summary: Elimina un codice sconto
 *     tags: [Coupons]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Codice sconto eliminato }
 *       403: { description: Non hai i permessi su questo codice sconto }
 */
router.delete('/:id', protect, authorize('restaurant_owner'), deleteCoupon);


module.exports = router;