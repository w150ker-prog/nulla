const mongoose = require('mongoose');

const MealSchema = new mongoose.Schema({
    idMeal: {
        type: String,
        required: true,
        unique: true
    },
    strMeal: {
        type: String,
        required: [true, 'Il nome del piatto è obbligatorio'],
        trim: true
    },
    strCategory: {
        type: String,
        trim: true
    },
    strArea: {
        type: String,
        trim: true
    },
    strInstructions: {
        type: String
    },
    strMealThumb: {
        type: String
    },
    strTags: {
        type: String
    },
    ingredients: {
        type: [String],
        default: []
    },
    measures: {
        type: [String],
        default: []
    }
}, {
    timestamps: true
});

MealSchema.index({ strMeal: 'text' });
MealSchema.index({ strCategory: 1 });
MealSchema.index({ ingredients: 1 });

module.exports = mongoose.model('Meal', MealSchema);