const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Crea un'istanza multer dedicata a una sottocartella di uploads/ (es. "menu", "restaurants")
function createUploader(subfolder) {
    const uploadDir = path.join(__dirname, '..', 'uploads', subfolder);
    if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir, { recursive: true });
    }

    const storage = multer.diskStorage({
        destination: (req, file, cb) => cb(null, uploadDir),
        filename: (req, file, cb) => {
            const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
            cb(null, uniqueSuffix + path.extname(file.originalname));
        }
    });

    const fileFilter = (req, file, cb) => {
        const allowed = ['.jpg', '.jpeg', '.png', '.webp'];
        const ext = path.extname(file.originalname).toLowerCase();
        if (allowed.includes(ext)) {
            cb(null, true);
        } else {
            cb(new Error('Formato immagine non supportato (usa jpg, png o webp)'));
        }
    };

    return multer({ storage, fileFilter, limits: { fileSize: 5 * 1024 * 1024 } });
}

module.exports = {
    uploadMenuPhoto: createUploader('menu'),
    uploadRestaurantPhoto: createUploader('restaurants')
};