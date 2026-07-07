const mongoose = require('mongoose');

const OrderItemSchema = new mongoose.Schema({
    menuItem: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'MenuItem',
        required: true
    },
    name: { type: String, required: true },   // snapshot al momento dell'ordine
    price: { type: Number, required: true },  // snapshot al momento dell'ordine
    quantity: { type: Number, required: true, min: 1 }
}, { _id: false });

const OrderSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    restaurant: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Restaurant',
        required: true
    },
    items: {
        type: [OrderItemSchema],
        required: true,
        validate: {
            validator: (arr) => arr.length > 0,
            message: 'Il carrello non può essere vuoto'
        }
    },
    totalPrice: {
        type: Number,
        required: true
    },
    status: {
        type: String,
        enum: ['ordinato', 'in_preparazione', 'in_consegna', 'consegnato'],
        default: 'ordinato'
    },
    deliveryType: {
        type: String,
        enum: ['ritiro', 'domicilio'],
        required: true
    },
    numberOfPeople: {
        type: Number,
        default: 1,
        min: 1
    },
    deliveryAddress: {
        type: String,
        // obbligatorio solo se deliveryType è 'domicilio'
        required: function () { return this.deliveryType === 'domicilio'; }
    },
    deliveryCost: {
        type: Number,
        default: 0
    },
    distanceKm: {
        type: Number,
        default: null
    },
    paymentMethod: {
        type: String,
        enum: ['carta_credito', 'carta_prepagata', 'contanti'],
        required: true
    },
    appliedCoupon: {
        code: { type: String, default: null },
        discountPercent: { type: Number, default: 0 },
        discountAmount: { type: Number, default: 0 }
    },
}, {
    timestamps: true
});

OrderSchema.index({ restaurant: 1, status: 1 });
OrderSchema.index({ user: 1 });

module.exports = mongoose.model('Order', OrderSchema);