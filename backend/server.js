const express = require('express');
const dotenv = require('dotenv');
const cors = require('cors');
const connectDB = require('./config/db');
const seedMeals = require('./utils/seedMeals');
const swaggerUi = require('swagger-ui-express');
const swaggerSpec = require('./config/swagger');
const path = require('path');

// leggiamo le variabili dal file .env
dotenv.config({path: './mongo.env'});

// ci connettiamo ad atlas
connectDB().then(() => {
    seedMeals();
});
//avvio server
const app = express();

//middlwware
app.use(cors()); // Permette al frontend di comunicare con questo backend altrimenti sarebbero bloccati
app.use(express.json()); // Permette al server di capire i dati in formato JSON inviati nei "body" delle richieste
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// 5. Rotta di test per vedere se funziona
/*app.get('/', (req, res) => {
    res.send('worka');
});*/
app.use(express.static(path.join(__dirname, '..', 'frontend'))); // serve il frontend (HTML, CSS, JS)
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/restaurants', require('./routes/restaurantRoutes'));
app.use('/uploads', express.static('uploads'));
app.use('/api/menu', require('./routes/menuRoutes'));
app.use('/api/orders', require('./routes/orderRoutes'));
app.use('/api/coupons', require('./routes/couponRoutes'));
// 6. Avvio del server
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`server in attesa su ${PORT}`);
});