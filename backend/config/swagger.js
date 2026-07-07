const swaggerJsdoc = require('swagger-jsdoc');

const options = {
    definition: {
        openapi: '3.0.0',
        info: {
            title: 'FastFood API',
            version: '1.0.0',
            description: 'API REST per il progetto FastFood — Programmazione Web e Mobile A.A. 2025/2026'
        },
        servers: [
            { url: 'http://localhost:5000/api', description: 'Server locale' }
        ],
        components: {
            securitySchemes: {
                bearerAuth: {
                    type: 'http',
                    scheme: 'bearer',
                    bearerFormat: 'JWT'
                }
            }
        },
        security: [{ bearerAuth: [] }]
    },
    // dove cercare i commenti JSDoc da cui generare la documentazione
    apis: ['./routes/*.js']
};

module.exports = swaggerJsdoc(options);