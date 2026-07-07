let myRestaurants = [];
let currentRestaurant = null;

const ACTIVE_RESTAURANT_KEY = 'ff_active_restaurant_id';

document.addEventListener('DOMContentLoaded', () => {
    const user = getUser();
    if (!user || user.role !== 'restaurant_owner') {
        window.location.href = 'login.html';
        return;
    }
    loadRestaurants();
});




async function loadRestaurants() {
    try {
        const data = await apiRequest('/restaurants/me');
        myRestaurants = data.restaurants;

        if (myRestaurants.length === 0) {
            document.getElementById('create-restaurant-section').classList.remove('d-none');
            return;
        }

        // Ripristina l'ultimo ristorante selezionato, se esiste ancora tra i propri
        const savedId = localStorage.getItem(ACTIVE_RESTAURANT_KEY);
        const savedRestaurant = myRestaurants.find((r) => r._id === savedId);
        currentRestaurant = savedRestaurant || myRestaurants[0];

        renderRestaurantSelector();
        showDashboard();
    } catch (error) {
        showToast(error.message, 'error');
    }
}

function renderRestaurantSelector() {
    const bar = document.getElementById('restaurant-selector-bar');
    bar.classList.remove('d-none'); // il bottone "Nuovo ristorante" deve essere sempre visibile

    initRestaurantDropdown({
        wrapperId: 'restaurant-dropdown',
        triggerId: 'restaurant-dropdown-trigger',
        labelId: 'restaurant-dropdown-label',
        menuId: 'restaurant-dropdown-menu',
        restaurants: myRestaurants,
        currentId: currentRestaurant._id,
        onSelect: (selected) => {
            currentRestaurant = selected;
            localStorage.setItem(ACTIVE_RESTAURANT_KEY, currentRestaurant._id);
            showDashboard();
        }
    });
}

document.getElementById('add-restaurant-btn').addEventListener('click', () => {
    document.getElementById('dashboard-section').classList.add('d-none');
    document.getElementById('create-restaurant-section').classList.remove('d-none');
});

function showDashboard() {
    document.getElementById('create-restaurant-section').classList.add('d-none');
    document.getElementById('dashboard-section').classList.remove('d-none');

    document.getElementById('rest-name').textContent = currentRestaurant.name;
    document.getElementById('rest-address').innerHTML = `<i class="bi bi-geo-alt"></i> ${currentRestaurant.address}`;
    document.getElementById('rest-phone').innerHTML = `<i class="bi bi-telephone"></i> ${currentRestaurant.phone}`;
    const photoPreview = document.getElementById('rest-photo-preview');
    photoPreview.innerHTML = currentRestaurant.photo
        ? `<img src="${currentRestaurant.photo}" style="width:100%; max-width:240px; height:120px; object-fit:cover; border-radius:8px;">`
        : '';
    loadMenu();
    loadCoupons();
}

// ---------- Creazione ristorante ----------
document.getElementById('create-restaurant-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const errorBox = document.getElementById('create-restaurant-error');
    errorBox.classList.add('d-none');

    const formData = new FormData();
    formData.append('name', document.getElementById('r-name').value.trim());
    formData.append('address', document.getElementById('r-address').value.trim());
    formData.append('phone', document.getElementById('r-phone').value.trim());
    formData.append('vatNumber', document.getElementById('r-vat').value.trim());
    formData.append('photoUrl', document.getElementById('r-photo-url').value.trim());
    const photoFile = document.getElementById('r-photo-file').files[0];
    if (photoFile) formData.append('photo', photoFile);

    try {
        const data = await apiRequest('/restaurants', { method: 'POST', body: formData, isFormData: true });
        myRestaurants.push(data.restaurant);
        currentRestaurant = data.restaurant;
        localStorage.setItem(ACTIVE_RESTAURANT_KEY, currentRestaurant._id);

        document.getElementById('create-restaurant-form').reset();
        renderRestaurantSelector();
        showDashboard();
    } catch (error) {
        errorBox.textContent = error.message;
        errorBox.classList.remove('d-none');
    }
});

// ---------- Modifica ristorante ----------
document.getElementById('edit-restaurant-btn').addEventListener('click', () => {
    const form = document.getElementById('edit-restaurant-form');
    form.classList.toggle('d-none');
    document.getElementById('e-name').value = currentRestaurant.name;
    document.getElementById('e-address').value = currentRestaurant.address;
    document.getElementById('e-phone').value = currentRestaurant.phone;
});

document.getElementById('edit-restaurant-form').addEventListener('submit', async (e) => {
    e.preventDefault();

    const formData = new FormData();
    formData.append('name', document.getElementById('e-name').value.trim());
    formData.append('address', document.getElementById('e-address').value.trim());
    formData.append('phone', document.getElementById('e-phone').value.trim());
    formData.append('photoUrl', document.getElementById('e-photo-url').value.trim());
    const photoFile = document.getElementById('e-photo-file').files[0];
    if (photoFile) formData.append('photo', photoFile);

    try {
        const data = await apiRequest(`/restaurants/${currentRestaurant._id}`, {
            method: 'PUT',
            body: formData,
            isFormData: true
        });
        currentRestaurant = data.restaurant;
        const index = myRestaurants.findIndex((r) => r._id === currentRestaurant._id);
        myRestaurants[index] = currentRestaurant;
        renderRestaurantSelector();
        showDashboard();
        document.getElementById('edit-restaurant-form').classList.add('d-none');
        document.getElementById('e-photo-url').value = '';
        document.getElementById('e-photo-file').value = '';
        document.getElementById('e-remove-photo').checked = false;
    } catch (error) {
        showToast(error.message, 'error');
    }
});

document.getElementById('e-remove-photo').addEventListener('change', (e) => {
    const disabled = e.target.checked;
    document.getElementById('e-photo-url').disabled = disabled;
    document.getElementById('e-photo-file').disabled = disabled;
    if (disabled) {
        document.getElementById('e-photo-url').value = '';
        document.getElementById('e-photo-file').value = '';
    }
});

//eliminazione ristorante
document.getElementById('delete-restaurant-btn').addEventListener('click', async () => {
    if (!confirm('Eliminare definitivamente il ristorante? Questa azione non è reversibile.')) return;
    try {
        await apiRequest(`/restaurants/${currentRestaurant._id}`, { method: 'DELETE' });
        myRestaurants = myRestaurants.filter((r) => r._id !== currentRestaurant._id);
        localStorage.removeItem(ACTIVE_RESTAURANT_KEY);

        if (myRestaurants.length === 0) {
            document.getElementById('dashboard-section').classList.add('d-none');
            document.getElementById('create-restaurant-section').classList.remove('d-none');
        } else {
            currentRestaurant = myRestaurants[0];
            localStorage.setItem(ACTIVE_RESTAURANT_KEY, currentRestaurant._id);
            renderRestaurantSelector();
            showDashboard();
        }
    } catch (error) {
        showToast(error.message, 'error');
    }
});

// ---------- Switch modalità aggiunta piatto ----------
document.querySelectorAll('.menu-mode-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.menu-mode-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        const mode = btn.dataset.mode;
        document.getElementById('catalog-mode').classList.toggle('d-none', mode !== 'catalog');
        document.getElementById('custom-mode').classList.toggle('d-none', mode !== 'custom');
    });
});

// ---------- Ricerca nel catalogo ----------
let catalogDebounceTimer;

async function searchCatalog() {
    const query = document.getElementById('catalog-search').value.trim();
    const resultsBox = document.getElementById('catalog-results');
    if (!query) {
        resultsBox.innerHTML = '';
        return;
    }

    try {
        const data = await apiRequest(`/menu/catalog?name=${encodeURIComponent(query)}`);
        if (data.meals.length === 0) {
            resultsBox.innerHTML = `<p style="color: var(--ff-text-muted);">Nessun piatto trovato.</p>`;
            return;
        }
        resultsBox.innerHTML = data.meals.map((meal) => `
            <div class="d-flex align-items-center justify-content-between p-2 mb-2" style="background: var(--ff-surface-alt); border-radius: 6px;">
                <span>${meal.strMeal} <span style="color: var(--ff-text-muted); font-size: 12px;">(${meal.strCategory})</span></span>
                <div class="d-flex gap-2 align-items-center">
                    <input type="number" step="0.01" placeholder="Prezzo €" class="form-control ff-form-control add-price-input" style="width: 100px;" data-meal-id="${meal._id}">
                    <button type="button" class="btn btn-ff-primary btn-sm add-from-catalog-btn" data-meal-id="${meal._id}">Aggiungi</button>
                </div>
            </div>
        `).join('');

        document.querySelectorAll('.add-from-catalog-btn').forEach((btn) => {
            btn.addEventListener('click', () => addFromCatalog(btn.dataset.mealId));
        });
    } catch (error) {
        resultsBox.innerHTML = `<p style="color: var(--ff-accent);">${error.message}</p>`;
    }
}

document.getElementById('catalog-search-btn').addEventListener('click', searchCatalog);
document.getElementById('catalog-search').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') searchCatalog();
});
document.getElementById('catalog-search').addEventListener('input', () => {
    clearTimeout(catalogDebounceTimer);
    catalogDebounceTimer = setTimeout(searchCatalog, 400);
});

async function addFromCatalog(mealId) {
    const priceInput = document.querySelector(`.add-price-input[data-meal-id="${mealId}"]`);
    const price = parseFloat(priceInput.value);
    if (!price || price <= 0) {
        showToast('Inserisci un prezzo valido prima di aggiungere il piatto.', 'error');
        return;
    }
    try {
        await apiRequest('/menu', { method: 'POST', body: { mealId, price, restaurantId: currentRestaurant._id } });
        showToast('Piatto aggiunto al menu.', 'success');
        loadMenu();
    } catch (error) {
        showToast(error.message, 'error');
    }
}

// ---------- Aggiunta piatto personalizzato ----------
document.getElementById('custom-form').addEventListener('submit', async (e) => {
    e.preventDefault();

    const formData = new FormData();
    formData.append('name', document.getElementById('c-name').value.trim());
    formData.append('category', document.getElementById('c-category').value.trim());
    formData.append('price', document.getElementById('c-price').value);
    formData.append('ingredients', document.getElementById('c-ingredients').value.trim());
    formData.append('allergens', document.getElementById('c-allergens').value.trim());
    formData.append('instructions', document.getElementById('c-instructions').value.trim());

    formData.append('restaurantId', currentRestaurant._id);
    const photoFile = document.getElementById('c-photo').files[0];
    if (photoFile) formData.append('photo', photoFile);

    try {
        await apiRequest('/menu/custom', { method: 'POST', body: formData, isFormData: true });
        showToast('Piatto personalizzato aggiunto.', 'success');
        document.getElementById('custom-form').reset();
        loadMenu();
    } catch (error) {
        showToast(error.message, 'error');
    }
});

// ---------- Caricamento e gestione del menu esistente ----------
async function loadMenu() {
    const scrollPos = window.scrollY;
    const menuList = document.getElementById('menu-list');
    menuList.innerHTML = `<p style="color: var(--ff-text-muted);">Caricamento menu...</p>`;

    try {
        const data = await apiRequest(`/menu/restaurant/${currentRestaurant._id}?includeUnavailable=true`);

        if (data.menuItems.length === 0) {
            menuList.innerHTML = `<p style="color: var(--ff-text-muted);">Non hai ancora aggiunto piatti al menu.</p>`;
            return;
        }

        menuList.innerHTML = data.menuItems.map((item) => `
            <div class="col-md-4">
                <div class="ff-card">
                    <div class="ff-card-img" style="${item.photo ? `background-image:url('${item.photo}')` : ''}">
                        ${item.photo ? '' : '<i class="bi bi-egg-fried"></i>'}
                    </div>
                    <div class="ff-card-body">
                       <p class="ff-card-title">${item.name} ${!item.available ? '<span class="ff-badge-danger" style="font-size:11px; margin-left:6px;">Nascosto</span>' : ''}</p>
                        <p class="ff-card-price mb-2">€ ${item.price.toFixed(2)}</p>
                        <div class="d-flex gap-2">
                            <button type="button" class="btn btn-ff-outline btn-sm toggle-available-btn" data-id="${item._id}" data-available="${item.available}">
                                ${item.available ? 'Nascondi' : 'Riattiva'}
                            </button>
                            <button type="button" class="btn btn-ff-outline btn-sm delete-item-btn" data-id="${item._id}" style="border-color: var(--ff-accent); color: var(--ff-accent);">Elimina</button>
                        </div>
                    </div>
                </div>
            </div>
        `).join('');

        document.querySelectorAll('.toggle-available-btn').forEach((btn) => {
            btn.addEventListener('click', () => toggleAvailable(btn.dataset.id, btn.dataset.available === 'true'));
        });
        document.querySelectorAll('.delete-item-btn').forEach((btn) => {
            btn.addEventListener('click', () => deleteMenuItem(btn.dataset.id));
        });
    } catch (error) {
        menuList.innerHTML = `<p style="color: var(--ff-accent);">${error.message}</p>`;
    }
    window.scrollTo(0, scrollPos);
}

async function toggleAvailable(id, currentlyAvailable) {
    try {
        await apiRequest(`/menu/${id}`, { method: 'PUT', body: { available: !currentlyAvailable } });
        loadMenu();
    } catch (error) {
        showToast(error.message, 'error');
    }
}

async function deleteMenuItem(id) {
    if (!confirm('Rimuovere questo piatto dal menu?')) return;
    try {
        await apiRequest(`/menu/${id}`, { method: 'DELETE' });
        loadMenu();
    } catch (error) {
        showToast(error.message, 'error');
    }
}


async function loadCoupons() {
    const list = document.getElementById('coupons-list');
    try {
        const data = await apiRequest(`/coupons/me?restaurantId=${currentRestaurant._id}`);
        if (data.coupons.length === 0) {
            list.innerHTML = `<p style="color: var(--ff-text-muted); font-size: 13px;">Nessun codice sconto creato.</p>`;
            return;
        }
        list.innerHTML = data.coupons.map((c) => `
            <div class="d-flex align-items-center justify-content-between p-2 mb-2" style="background: var(--ff-surface-alt); border-radius: 6px;">
                <span class="ff-mono">${c.code} — ${c.discountPercent}% ${!c.active ? '<span class="ff-badge-danger" style="margin-left:6px;">Disattivo</span>' : ''}</span>
                <span style="font-size: 12px; color: var(--ff-text-muted);">${c.usedCount}${c.maxUses ? '/' + c.maxUses : ''} usi</span>
                <div class="d-flex gap-2">
                    <button type="button" class="btn btn-ff-outline btn-sm toggle-coupon-btn" data-id="${c._id}">${c.active ? 'Disattiva' : 'Attiva'}</button>
                    <button type="button" class="btn btn-ff-outline btn-sm delete-coupon-btn" data-id="${c._id}" style="border-color: var(--ff-accent); color: var(--ff-accent);">Elimina</button>
                </div>
            </div>
        `).join('');

        document.querySelectorAll('.toggle-coupon-btn').forEach((btn) => {
            btn.addEventListener('click', async () => {
                await apiRequest(`/coupons/${btn.dataset.id}/toggle`, { method: 'PUT' });
                loadCoupons();
            });
        });
        document.querySelectorAll('.delete-coupon-btn').forEach((btn) => {
            btn.addEventListener('click', async () => {
                if (!confirm('Eliminare questo codice sconto?')) return;
                await apiRequest(`/coupons/${btn.dataset.id}`, { method: 'DELETE' });
                loadCoupons();
            });
        });
    } catch (error) {
        list.innerHTML = `<p style="color: var(--ff-accent);">${error.message}</p>`;
    }
}

document.getElementById('coupon-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
        await apiRequest('/coupons', {
            method: 'POST',
            body: {
                code: document.getElementById('coupon-code').value.trim(),
                discountPercent: parseInt(document.getElementById('coupon-percent').value),
                maxUses: document.getElementById('coupon-maxuses').value ? parseInt(document.getElementById('coupon-maxuses').value) : null,
                restaurantId: currentRestaurant._id
            }
        });
        showToast('Codice sconto creato.', 'success');
        document.getElementById('coupon-form').reset();
        loadCoupons();
    } catch (error) {
        showToast(error.message, 'error');
    }
});


// Partita IVA: solo cifre, massimo 11
function limitToDigits(input, maxDigits) {
    input.addEventListener('input', () => {
        input.value = input.value.replace(/\D/g, '').slice(0, maxDigits);
    });
}
limitToDigits(document.getElementById('r-vat'), 11);

// Telefono: solo cifre, raggruppate 3-3-4 (es. 333 123 4567), massimo 10 cifre
function formatPhoneInput(input) {
    input.addEventListener('input', () => {
        const digits = input.value.replace(/\D/g, '').slice(0, 10);
        const groups = [digits.slice(0, 3), digits.slice(3, 6), digits.slice(6, 10)].filter(Boolean);
        input.value = groups.join(' ');
    });
}
formatPhoneInput(document.getElementById('r-phone'));
formatPhoneInput(document.getElementById('e-phone'));