const mongoose = require('mongoose');

const RestaurantSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Il nome del ristorante è obbligatorio'],
        trim: true
    },
    address: {
        type: String,
        required: [true, "L'indirizzo del ristorante è obbligatorio"]
    },
    phone: {
        type: String,
        required: [true, 'Il numero di telefono è obbligatorio'],
        validate: {
            validator: (v) => /^\d{9,10}$/.test(v.replace(/\s/g, '')),
            message: 'Il numero di telefono deve avere 9 o 10 cifre'
        }
    },
    vatNumber: {
        type: String,
        required: [true, 'La partita IVA è obbligatoria'],
        unique: true,
        trim: true,
        validate: {
            validator: (v) => /^\d{11}$/.test(v),
            message: 'La partita IVA deve essere composta da esattamente 11 cifre'
        }
    },
    owner: { 
        type: mongoose.Schema.Types.ObjectId, // salviamo il ristoratore come id univoco generato da mongo db 
        ref: 'User', // Collega questo campo al modello User
        required: [true, 'Il ristorante deve avere un proprietario (Ristoratore)']
    },
    location: {
    lat: { type: Number },
    lon: { type: Number }
    },
    photo: {
        type: String,
        default: null
    },
}, {
    timestamps: true
});

module.exports = mongoose.model('Restaurant', RestaurantSchema);