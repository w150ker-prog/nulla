const mongoose = require('mongoose');

const MenuItemSchema = new mongoose.Schema({
    restaurant: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Restaurant',
        required: true
    },
    meal: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Meal',
        default: null // null se è un piatto custom creato dal ristoratore
    },
    name: {
        type: String,
        required: [true, 'Il nome del piatto è obbligatorio'],
        trim: true
    },
    category: {
        type: String,
        trim: true
    },
    price: {
        type: Number,
        required: [true, 'Il prezzo è obbligatorio'],
        min: [0, 'Il prezzo non può essere negativo']
    },
    ingredients: {
        type: [String],
        default: []
    },
    allergens: {
    type: [String],
    enum: ['glutine', 'lattosio', 'uova', 'soia', 'frutta_a_guscio', 'pesce', 'crostacei', 'arachidi', 'sedano', 'senape', 'sesamo', 'solfiti', 'lupini', 'molluschi'],
    default: []
    },
    photo: {
        type: String, // path relativo del file caricato, es. /uploads/menu/xxx.jpg
        default: null
    },
    instructions: {
        type: String,
        default: null
    },
    isCustom: {
        type: Boolean,
        default: false
    },
    available: {
        type: Boolean,
        default: true // permette di "nascondere" un piatto senza cancellarlo
    }
}, {
    timestamps: true
});

// Un piatto del catalogo può comparire una sola volta nel menu di un ristorante.
// L'indice si applica solo quando "meal" non è null (i piatti custom non sono vincolati).
MenuItemSchema.index(
    { restaurant: 1, meal: 1 },
    { unique: true, partialFilterExpression: { meal: { $type: 'objectId' } } }
);

MenuItemSchema.index({ restaurant: 1, category: 1 });
MenuItemSchema.index({ restaurant: 1, name: 1 });

module.exports = mongoose.model('MenuItem', MenuItemSchema);