// Base URL delle API: essendo servite dallo stesso server Express (static + API),
// basta un percorso relativo, funziona sia in locale che dopo un eventuale deploy.
const API_BASE = '/api';

// Legge il token salvato dopo il login
function getToken() {
    return localStorage.getItem('ff_token');
}

function getUser() {
    const raw = localStorage.getItem('ff_user');
    return raw ? JSON.parse(raw) : null;
}

function saveSession(token, user) {
    localStorage.setItem('ff_token', token);
    localStorage.setItem('ff_user', JSON.stringify(user));
}

function clearSession() {
    localStorage.removeItem('ff_token');
    localStorage.removeItem('ff_user');
}

function isLoggedIn() {
    return !!getToken();
}

/**
 * Wrapper unico per tutte le chiamate alle API.
 * Aggiunge automaticamente l'header Authorization se l'utente è loggato,
 * e gestisce il parsing JSON e gli errori in modo uniforme.
 *
 * @param {string} path - es. '/restaurants' oppure '/auth/login'
 * @param {object} options - { method, body, isFormData }
 */
async function apiRequest(path, options = {}) {
    const { method = 'GET', body = null, isFormData = false } = options;

    const headers = {};
    const token = getToken();
    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }
    if (!isFormData) {
        headers['Content-Type'] = 'application/json';
    }

    const fetchOptions = { method, headers };
    if (body) {
        fetchOptions.body = isFormData ? body : JSON.stringify(body);
    }

    const response = await fetch(`${API_BASE}${path}`, fetchOptions);
    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        // Propaghiamo un errore con il messaggio che arriva dal backend,
        // così chi chiama apiRequest può mostrarlo direttamente all'utente.
        throw new Error(data.message || 'Si è verificato un errore, riprova.');
    }

    return data;
}
