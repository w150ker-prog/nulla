const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userschema = new mongoose.Schema({
    name:{
        type: String,
        required: [true, 'il nome è obbligatorio'],
        unique: false,
        trim: true
    },
    lastname:{
        type: String,
        required: [true, 'il cognome è obbligatorio'],
        unique: false,
        trim: true
    },
    username: {
        type: String,
        required: [true, 'Il nome utente è obbligatorio'],
        unique: true, // Non possono esserci due username uguali
        trim: true // Rimuove gli spazi vuoti all'inizio e alla fine
    },
    email: {
        type: String,
        required: [true, "L'email è obbligatoria"],
        unique: true,
        trim: true,
        lowercase: true // Salva l'email sempre in minuscolo
    },
    password: {
        type: String,
        required: [true, 'La password è obbligatoria'],
        minlength: [6, 'La password deve essere di almeno 6 caratteri'],
        select: false
    },
    address: {
        type: String,
        required: false
    },
    role: {
        type: String,
        enum: ['client', 'restaurant_owner'], // Accetta SOLO uno di questi due valori
        required: true
    },
    // --- CAMPI SPECIFICI PER IL CLIENTE ---
    paymentMethod: {
        type: String, // Sarà un dato fittizio (es. "Carta di Credito", "PayPal")
        default: 'Contanti'
    },
    preferences: {
        marketingConsent: {
            type: Boolean,
            default: false
        },
        favoriteCategory: {
            type: String,
            default: null
        }
    }
}, {
    timestamps: true // Crea automaticamente i campi 'createdAt' e 'updatedAt' (utilissimi per tracciare quando un utente si è iscritto)
});

// Hasha la password solo se è stata creata/modificata
userschema.pre('save', async function () {
    if (!this.isModified('password')) return;
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
});

// Confronta la password in chiaro col hash salvato
userschema.methods.matchPassword = async function (enteredPassword) {
    return await bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('User', userschema);