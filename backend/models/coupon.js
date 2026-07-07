const mongoose = require('mongoose');

const CouponSchema = new mongoose.Schema({
    code: {
        type: String,
        required: [true, 'Il codice sconto è obbligatorio'],
        trim: true,
        uppercase: true
    },
    restaurant: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Restaurant',
        required: true
    },
    discountPercent: {
        type: Number,
        required: true,
        min: 1,
        max: 100
    },
    maxUses: {
        type: Number,
        default: null // null = illimitato
    },
    usedCount: {
        type: Number,
        default: 0
    },
    expiresAt: {
        type: Date,
        default: null // null = nessuna scadenza
    },
    active: {
        type: Boolean,
        default: true
    }
}, {
    timestamps: true
});

// Un codice deve essere unico solo all'interno dello stesso ristorante,
// così due ristoranti diversi possono usare entrambi "SCONTO10" senza conflitti.
CouponSchema.index({ code: 1, restaurant: 1 }, { unique: true });

module.exports = mongoose.model('Coupon', CouponSchema);