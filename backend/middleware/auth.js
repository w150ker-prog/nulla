const jwt = require('jsonwebtoken');
const User = require('../models/user');

// Verifica che la richiesta contenga un token JWT valido (header: Authorization: Bearer <token>)
// Se valido, attacca l'utente trovato a req.user così le rotte successive lo possono usare.
const protect = async (req, res, next) => {
    let token;

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
        token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
        return res.status(401).json({ success: false, message: 'Non autorizzato, token mancante' });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.user = await User.findById(decoded.id); // password esclusa di default (select:false nel model)

        if (!req.user) {
            return res.status(401).json({ success: false, message: 'Utente associato al token non trovato' });
        }

        next();
    } catch (error) {
        return res.status(401).json({ success: false, message: 'Non autorizzato, token non valido' });
    }
};

// Da usare dopo "protect": limita l'accesso solo ad alcuni ruoli
// Esempio: authorize('restaurant_owner')
const authorize = (...roles) => {
    return (req, res, next) => {
        if (!roles.includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: `Il ruolo '${req.user.role}' non ha accesso a questa risorsa`
            });
        }
        next();
    };
};


// Come "protect", ma non blocca la richiesta se il token manca o non è valido:
// semplicemente req.user resta undefined. Usato per rotte pubbliche che si comportano
// diversamente se chi chiama è autenticato (es. il proprietario vede più dati).
const optionalAuth = async (req, res, next) => {
    let token;
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
        token = req.headers.authorization.split(' ')[1];
    }

    if (!token) return next();

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.user = await User.findById(decoded.id);
    } catch (error) {
        // Token non valido: ignoriamo silenziosamente, la richiesta prosegue come "anonima"
    }
    next();
};

module.exports = { protect, authorize, optionalAuth };

