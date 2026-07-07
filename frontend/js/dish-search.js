function renderDishes(menuItems) {
    const grid = document.getElementById('dishes-grid');
    const section = document.getElementById('dishes-section');

    if (menuItems.length === 0) {
        section.classList.add('d-none');
        return;
    }
    section.classList.remove('d-none');

    grid.innerHTML = menuItems.map((item) => `
        <div class="col-md-4">
            <div class="ff-card">
                <div class="ff-card-img" style="${item.photo ? `background-image:url('${item.photo}')` : ''}">
                    ${item.photo ? '' : '<i class="bi bi-egg-fried"></i>'}
                </div>
                <div class="ff-card-body">
                    <p class="ff-card-title">${item.name}</p>
                    <p style="color: var(--ff-text-muted); font-size: 12px;" class="mb-2">
                        <i class="bi bi-shop"></i> ${item.restaurant ? item.restaurant.name : 'Ristorante'}
                    </p>
                    ${item.allergens && item.allergens.length > 0
                        ? `<p style="color: var(--ff-text-muted); font-size: 11px;" class="mb-2">Allergeni: ${item.allergens.join(', ')}</p>`
                        : ''}
                    <div class="d-flex justify-content-between align-items-center">
                        <span class="ff-card-price">€ ${item.price.toFixed(2)}</span>
                        <a href="restaurant.html?id=${item.restaurant?._id}" class="btn btn-ff-outline btn-sm">Vai al ristorante</a>
                    </div>
                </div>
            </div>
        </div>
    `).join('');
}

async function searchDishes(query, filters) {
    try {
        const params = new URLSearchParams({ ...(query ? { name: query } : {}), ...filters }).toString();
        const data = await apiRequest(`/menu/search${params ? '?' + params : ''}`);
        renderDishes(data.menuItems);
    } catch (error) {
        document.getElementById('dishes-grid').innerHTML = `<p style="color: var(--ff-accent);">${error.message}</p>`;
    }
}

function isSearchActive() {
    const query = document.getElementById('navbar-search-input')?.value.trim() || '';
    const ingredient = document.getElementById('filter-ingredient').value.trim();
    const maxPrice = document.getElementById('filter-maxprice').value;
    const hasExcludedAllergens = document.querySelectorAll('.allergen-chip:not(.active)').length > 0;
    const activeCategory = document.querySelector('.quick-category-btn.active')?.dataset.category;
    const panelOpen = !document.getElementById('advanced-filters-panel')?.classList.contains('d-none');
    return !!(query || ingredient || maxPrice || hasExcludedAllergens || activeCategory || panelOpen);
}

// ---------- Ricerca unica: interroga ristoranti + piatti in parallelo ----------
function runUnifiedSearch(queryOverride) {
    const query = queryOverride !== undefined ? queryOverride : (document.getElementById('navbar-search-input')?.value.trim() || '');
    const ingredient = document.getElementById('filter-ingredient').value.trim();
    const maxPrice = document.getElementById('filter-maxprice').value;
    const excludedAllergens = Array.from(document.querySelectorAll('.allergen-chip:not(.active)')).map((el) => el.dataset.allergen);

    const restaurantFilters = {};
    if (query) restaurantFilters.q = query;
    loadRestaurants(restaurantFilters);

    const dishFilters = {};
    if (ingredient) dishFilters.ingredient = ingredient;
    if (maxPrice) dishFilters.maxPrice = maxPrice;
    if (excludedAllergens.length > 0) dishFilters.excludeAllergens = excludedAllergens.join(',');

    searchDishes(query, dishFilters);
    updateOffersVisibility();
}

function initHomeSearch() {
    // Se arriviamo con ?q=... nell'URL (rimando da un'altra pagina), eseguiamo subito quella ricerca
    const urlParams = new URLSearchParams(window.location.search);
    const initialQuery = urlParams.get('q') || '';
    runUnifiedSearch(initialQuery);
}

let filterDebounceTimer;
['filter-ingredient', 'filter-maxprice'].forEach((id) => {
    const input = document.getElementById(id);
    input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') runUnifiedSearch();
    });
    input.addEventListener('input', () => {
        clearTimeout(filterDebounceTimer);
        filterDebounceTimer = setTimeout(() => runUnifiedSearch(), 400);
    });
});

document.querySelectorAll('.allergen-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
        chip.classList.toggle('active');
        runUnifiedSearch();
    });
});

document.querySelectorAll('.quick-category-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.quick-category-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');

        const category = btn.dataset.category;
        document.getElementById('navbar-search-input').value = '';

        if (!category) {
            document.getElementById('restaurants-section').classList.remove('d-none');
            runUnifiedSearch('');
        } else {
            searchDishes('', { category });
            document.getElementById('restaurants-section').classList.add('d-none');
        }

        updateOffersVisibility();

    });
});

document.addEventListener('ff:navbar-ready', initHomeSearch);

