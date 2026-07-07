const path = require('path');
const fs = require('fs');
const Meal = require('../models/meal');

const seedMeals = async () => {
    try {
        const filePath = path.join(__dirname, 'meals_1.json');
        const raw = fs.readFileSync(filePath, 'utf-8');
        const meals = JSON.parse(raw);

        let inserted = 0;

        for (const m of meals) {
            const exists = await Meal.findOne({ idMeal: m.idMeal });
            if (exists) continue;

            await Meal.create({
                idMeal: m.idMeal,
                strMeal: m.strMeal,
                strCategory: m.strCategory,
                strArea: m.strArea,
                strInstructions: m.strInstructions,
                strMealThumb: m.strMealThumb,
                strTags: m.strTags,
                ingredients: m.ingredients || [],
                measures: m.measures || []
            });
            inserted++;
        }

        if (inserted > 0) {
            console.log(`Catalogo piatti: inseriti ${inserted} nuovi piatti`);
        } else {
            console.log('Catalogo piatti: già aggiornato, nessun inserimento necessario');
        }
    } catch (error) {
        console.error('Errore durante il seed dei piatti:', error.message);
    }
};

module.exports = seedMeals;