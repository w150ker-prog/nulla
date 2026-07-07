const express = require('express');
const router = express.Router();
const {
    createOrder,
    previewDelivery,
    getMyOrders,
    getRestaurantOrders,
    getWaitTime,
    updateOrderStatus,
    confirmDelivery,
    getRestaurantStats,
    getPendingOrdersCount
} = require('../controllers/orderController');
const { protect, authorize } = require('../middleware/auth');

/**
 * @swagger
 * /orders:
 *   post:
 *     summary: Crea un nuovo ordine (ritiro o consegna a domicilio)
 *     tags: [Orders]
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [restaurantId, items, deliveryType]
 *             properties:
 *               restaurantId: { type: string }
 *               items:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     menuItemId: { type: string }
 *                     quantity: { type: integer }
 *               deliveryType: { type: string, enum: [ritiro, domicilio] }
 *               numberOfPeople: { type: integer, description: "obbligatorio >= 2 per la consegna a domicilio" }
 *               deliveryAddress: { type: string, description: "obbligatorio se deliveryType è domicilio" }
 *     responses:
 *       201: { description: Ordine creato, con calcolo automatico di distanza e costo consegna se a domicilio }
 *       400: { description: Carrello vuoto, piatto non disponibile o consegna non valida per il numero di persone }
 */
router.post('/', protect, authorize('client'), createOrder);

/**
 * @swagger
 * /orders/me:
 *   get:
 *     summary: Elenco degli ordini del cliente loggato (presenti e passati)
 *     tags: [Orders]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Lista ordini del cliente }
 */
router.get('/me', protect, authorize('client'), getMyOrders);


/**
 * @swagger
 * /orders/pending-count:
 *   get:
 *     summary: Conta gli ordini da processare su tutti i ristoranti dell'utente loggato
 *     tags: [Orders]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Numero di ordini in stato "ordinato" }
 */
router.get('/pending-count', protect, authorize('restaurant_owner'), getPendingOrdersCount);



/**
 * @swagger
 * /orders/restaurant:
 *   get:
 *     summary: Elenco degli ordini ricevuti da un ristorante specifico, filtrabile per stato
 *     tags: [Orders]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: query
 *         name: restaurantId
 *         required: true
 *         schema: { type: string }
 *       - in: query
 *         name: status
 *         schema: { type: string, enum: [ordinato, in_preparazione, in_consegna, consegnato] }
 *     responses:
 *       200: { description: Lista ordini del ristorante }
 *       404: { description: Ristorante non trovato o non di proprietà }
 */
router.get('/restaurant', protect, authorize('restaurant_owner'), getRestaurantOrders);





/**
 * @swagger
 * /orders/restaurant/stats:
 *   get:
 *     summary: Statistiche di un ristorante specifico (fatturato, scontrino medio, piatti più venduti, ecc.)
 *     tags: [Orders]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: query
 *         name: restaurantId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Statistiche del ristorante }
 *       404: { description: Ristorante non trovato o non di proprietà }
 */
router.get('/restaurant/stats', protect, authorize('restaurant_owner'), getRestaurantStats);

/**
 * @swagger
 * /orders/{id}/wait-time:
 *   get:
 *     summary: Stima il tempo di attesa dell'ordine (preparazione per il ritiro, preparazione+percorrenza per il domicilio)
 *     tags: [Orders]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Tempo stimato in minuti }
 *       404: { description: Ordine non trovato }
 */
router.get('/:id/wait-time', protect, getWaitTime);

/**
 * @swagger
 * /orders/{id}/status:
 *   put:
 *     summary: Avanza lo stato di un ordine (solo il ristoratore proprietario)
 *     tags: [Orders]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [status]
 *             properties:
 *               status: { type: string, enum: [in_preparazione, in_consegna, consegnato] }
 *     responses:
 *       200: { description: Stato aggiornato }
 *       400: { description: Transizione di stato non valida }
 *       404: { description: Ordine non trovato }
 */
router.put('/:id/status', protect, authorize('restaurant_owner'), updateOrderStatus);

/**
 * @swagger
 * /orders/{id}/delivered:
 *   put:
 *     summary: Il cliente conferma la ricezione dell'ordine a domicilio
 *     tags: [Orders]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Ordine segnato come consegnato }
 *       400: { description: Ordine non in fase di consegna }
 *       404: { description: Ordine non trovato }
 */
router.put('/:id/delivered', protect, authorize('client'), confirmDelivery);


/**
 * @swagger
 * /orders/delivery-preview:
 *   get:
 *     summary: Anteprima distanza, costo e percorso di consegna prima di confermare l'ordine
 *     tags: [Orders]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: query
 *         name: restaurantId
 *         required: true
 *         schema: { type: string }
 *       - in: query
 *         name: address
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Distanza, costo e geometria del percorso }
 *       400: { description: Indirizzo non trovato o ristorante senza coordinate }
 */
router.get('/delivery-preview', protect, authorize('client'), previewDelivery);

module.exports = router;