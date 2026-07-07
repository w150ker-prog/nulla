const mongoose = require('mongoose');
// usiamo mongoose per connetterici a mongodb usiamo asinc await per non bloccare il server nell'attesa
const connectDB = async () => {
    try {
        
        const conn = await mongoose.connect(process.env.MONGO_URI);
        console.log(`MongoDB Connesso: ${conn.connection.host}`);
    } catch (error) {
        console.error(`Errore di connessione a MongoDB: ${error.message}`);
        
        process.exit(1);
    }
};

module.exports = connectDB;