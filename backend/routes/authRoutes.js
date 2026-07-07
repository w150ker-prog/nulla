const express = require('express');
const router = express.Router();
const {
    register, login, getMe, updateMe, updatePassword, deleteMe
} = require('../controllers/authController');
const { protect } = require('../middleware/auth');


/**
 * @swagger
 * /auth/register:
 *   post:
 *     summary: Registra un nuovo utente (cliente o ristoratore)
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, lastname, username, email, password, address, role]
 *             properties:
 *               name: { type: string }
 *               lastname: { type: string }
 *               username: { type: string }
 *               email: { type: string }
 *               password: { type: string }
 *               address: { type: string }
 *               role: { type: string, enum: [client, restaurant_owner] }
 *     responses:
 *       201: { description: Utente creato con token JWT }
 *       400: { description: Dati non validi o email/username già in uso }
 */
router.post('/register', register);

/**
 * @swagger
 * /auth/login:
 *   post:
 *     summary: Login utente
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email: { type: string }
 *               password: { type: string }
 *     responses:
 *       200: { description: Login riuscito, restituisce token JWT }
 *       401: { description: Credenziali non valide }
 */
router.post('/login', login);

/**
 * @swagger
 * /auth/me:
 *   get:
 *     summary: Dati dell'utente loggato
 *     tags: [Auth]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Dati utente }
 *       401: { description: Non autorizzato }
 */
router.get('/me', protect, getMe);

/**
 * @swagger
 * /auth/me:
 *   put:
 *     summary: Modifica il profilo dell'utente loggato
 *     tags: [Auth]
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name: { type: string }
 *               lastname: { type: string }
 *               address: { type: string }
 *     responses:
 *       200: { description: Profilo aggiornato }
 */
router.put('/me', protect, updateMe);

/**
 * @swagger
 * /auth/me/password:
 *   put:
 *     summary: Cambia la password dell'utente loggato
 *     tags: [Auth]
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [currentPassword, newPassword]
 *             properties:
 *               currentPassword: { type: string }
 *               newPassword: { type: string }
 *     responses:
 *       200: { description: Password aggiornata }
 *       401: { description: Password attuale errata }
 */
router.put('/me/password', protect, updatePassword);

/**
 * @swagger
 * /auth/me:
 *   delete:
 *     summary: Elimina l'account dell'utente loggato
 *     tags: [Auth]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Account eliminato }
 */
router.delete('/me', protect, deleteMe);

module.exports = router;