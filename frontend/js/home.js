function renderRestaurants(restaurants) {
    const grid = document.getElementById('restaurants-grid');
    const section = document.getElementById('restaurants-section');

    if (restaurants.length === 0) {
        section.classList.add('d-none');
        return;
    }
    section.classList.remove('d-none');

    grid.innerHTML = restaurants.map((r) => `
        <div class="col-md-4">
            <a href="restaurant.html?id=${r._id}" class="text-decoration-none">
                <div class="ff-card">
                    <div class="ff-card-img" style="${r.photo ? `background-image:url('${r.photo}')` : ''}">
                        ${r.photo ? '' : '<i class="bi bi-shop"></i>'}
                    </div>
                    <div class="ff-card-body">
                        <p class="ff-card-title">${r.name}</p>
                        <p class="ff-card-price mb-0"><i class="bi bi-geo-alt me-1"></i>${r.address}</p>
                    </div>
                </div>
            </a>
        </div>
    `).join('');
}

async function loadRestaurants(filters = {}) {
    try {
        const params = new URLSearchParams(filters).toString();
        const data = await apiRequest(`/restaurants${params ? '?' + params : ''}`);
        renderRestaurants(data.restaurants);
    } catch (error) {
        document.getElementById('restaurants-grid').innerHTML = `<p style="color: var(--ff-accent);">${error.message}</p>`;
    }
}

let hasPersonalizedOffers = false;

async function loadPersonalizedOffers() {
    const user = getUser();
    const category = user?.preferences?.favoriteCategory;

    if (!isLoggedIn() || !category) {
        hasPersonalizedOffers = false;
        updateOffersVisibility();
        return;
    }

    try {
        const data = await apiRequest(`/menu/search?category=${encodeURIComponent(category)}`);
        const items = data.menuItems.slice(0, 6);

        if (items.length === 0) {
            hasPersonalizedOffers = false;
            updateOffersVisibility();
            return;
        }

        hasPersonalizedOffers = true;
        document.getElementById('offers-grid').innerHTML = items.map((item) => `
            <div class="col-md-4">
                <a href="restaurant.html?id=${item.restaurant?._id}" class="text-decoration-none">
                    <div class="ff-card">
                        <div class="ff-card-img" style="${item.photo ? `background-image:url('${item.photo}')` : ''}">
                            ${item.photo ? '' : '<i class="bi bi-egg-fried"></i>'}
                        </div>
                        <div class="ff-card-body">
                            <p class="ff-card-title">${item.name}</p>
                            <p style="color: var(--ff-text-muted); font-size: 12px;" class="mb-2">
                                <i class="bi bi-shop"></i> ${item.restaurant ? item.restaurant.name : 'Ristorante'}
                            </p>
                            <span class="ff-card-price">€ ${item.price.toFixed(2)}</span>
                        </div>
                    </div>
                </a>
            </div>
        `).join('');
        updateOffersVisibility();
    } catch (error) {
        hasPersonalizedOffers = false;
        updateOffersVisibility();
    }
}

// Le offerte si vedono solo quando NON c'è nessuna ricerca/filtro attivo:
// altrimenti resterebbero fisse in cima anche sopra i risultati di una ricerca.
function updateOffersVisibility() {
    const section = document.getElementById('personalized-offers-section');
    section.classList.toggle('d-none', !hasPersonalizedOffers || isSearchActive());
}

document.addEventListener('DOMContentLoaded', loadPersonalizedOffers);

