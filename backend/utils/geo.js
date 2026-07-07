const NOMINATIM_URL = 'https://nominatim.openstreetmap.org/search';
const OSRM_URL = 'https://router.project-osrm.org/route/v1/driving';

// Trasforma un indirizzo testuale in coordinate {lat, lon}
const geocodeAddress = async (address) => {
    const url = `${NOMINATIM_URL}?q=${encodeURIComponent(address)}&format=json&limit=1`;
    const response = await fetch(url, {
        headers: { 'User-Agent': 'FastFoodApp-ProgettoUniversitario/1.0' }
    });
    const data = await response.json();

    if (!data || data.length === 0) {
        throw new Error(`Indirizzo non trovato: ${address}`);
    }

    return { lat: parseFloat(data[0].lat), lon: parseFloat(data[0].lon) };
};

// Calcola il percorso stradale reale tra due punti usando OSRM.
// Restituisce distanza (km) e geometria del percorso (array di [lat, lon]) da disegnare su mappa.
// Se OSRM non risponde, ripiega su una linea retta e sulla distanza in linea d'aria (Haversine).
const getRoute = async (from, to) => {
    try {
        const url = `${OSRM_URL}/${from.lon},${from.lat};${to.lon},${to.lat}?overview=full&geometries=geojson`;
        const response = await fetch(url);
        const data = await response.json();

        if (data.code !== 'Ok') throw new Error('Route non trovata');

        const route = data.routes[0];
        // GeoJSON dà [lon, lat]: Leaflet vuole [lat, lon], quindi invertiamo
        const geometry = route.geometry.coordinates.map(([lon, lat]) => [lat, lon]);

        return { distanceKm: route.distance / 1000, geometry, isFallback: false };
    } catch (error) {
        return {
            distanceKm: haversineDistanceKm(from, to),
            geometry: [[from.lat, from.lon], [to.lat, to.lon]],
            isFallback: true
        };
    }
};

const haversineDistanceKm = (from, to) => {
    const R = 6371;
    const toRad = (deg) => deg * (Math.PI / 180);
    const dLat = toRad(to.lat - from.lat);
    const dLon = toRad(to.lon - from.lon);
    const a = Math.sin(dLat / 2) ** 2 +
        Math.cos(toRad(from.lat)) * Math.cos(toRad(to.lat)) *
        Math.sin(dLon / 2) ** 2;
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
};

// Costo di consegna in base ai km: una tariffa fissa + un costo per km
const calculateDeliveryCost = (distanceKm) => {
    const baseFee = 2;
    const costPerKm = 0.8;
    return Math.round((baseFee + distanceKm * costPerKm) * 100) / 100;
};

module.exports = { geocodeAddress, getRoute, calculateDeliveryCost };