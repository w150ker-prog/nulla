let myRestaurants = [];
let currentRestaurant = null;
let activeStatusFilter = 'tutti';

const ACTIVE_RESTAURANT_KEY = 'ff_active_restaurant_id';

const STATUS_LABELS = {
    ordinato: 'Ordinato',
    in_preparazione: 'In preparazione',
    in_consegna: 'In consegna',
    consegnato: 'Consegnato'
};

const STATUS_BADGE_CLASS = {
    ordinato: 'ff-badge-neutral',
    in_preparazione: 'ff-badge-warning',
    in_consegna: 'ff-badge-warning',
    consegnato: 'ff-badge-success'
};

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
            document.getElementById('stats-grid').innerHTML = `<p style="color: var(--ff-text-muted);">Non hai ancora registrato un ristorante. Vai su "Il mio ristorante" per crearne uno.</p>`;
            return;
        }

        const savedId = localStorage.getItem(ACTIVE_RESTAURANT_KEY);
        const savedRestaurant = myRestaurants.find((r) => r._id === savedId);
        currentRestaurant = savedRestaurant || myRestaurants[0];

        renderRestaurantSelector();
        renderStatusTabs();
        loadStats();
        loadOrders();
    } catch (error) {
        showToast(error.message, 'error');
    }
}

function renderRestaurantSelector() {
    const bar = document.getElementById('restaurant-selector-bar-orders');

    if (myRestaurants.length <= 1) {
        bar.classList.add('d-none');
        return;
    }
    bar.classList.remove('d-none');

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
            loadStats();
            loadOrders();
        }
    });
}

// ---------- Statistiche ----------
async function loadStats() {
    const statsGrid = document.getElementById('stats-grid');
    try {
        const data = await apiRequest(`/orders/restaurant/stats?restaurantId=${currentRestaurant._id}`);
        const s = data.stats;

        statsGrid.innerHTML = `
            <div class="col-md-3 col-6">
                <div class="ff-card p-3">
                    <p style="color: var(--ff-text-muted); font-size: 12px;" class="mb-1">Ordini consegnati</p>
                    <p class="ff-display" style="font-size: 22px;">${s.totalOrdersDelivered}</p>
                </div>
            </div>
            <div class="col-md-3 col-6">
                <div class="ff-card p-3">
                    <p style="color: var(--ff-text-muted); font-size: 12px;" class="mb-1">Fatturato</p>
                    <p class="ff-display ff-mono" style="font-size: 22px;">€ ${s.totalRevenue.toFixed(2)}</p>
                </div>
            </div>
            <div class="col-md-3 col-6">
                <div class="ff-card p-3">
                    <p style="color: var(--ff-text-muted); font-size: 12px;" class="mb-1">Scontrino medio</p>
                    <p class="ff-display ff-mono" style="font-size: 22px;">€ ${s.averageOrderValue.toFixed(2)}</p>
                </div>
            </div>
            <div class="col-md-3 col-6">
                <div class="ff-card p-3">
                    <p style="color: var(--ff-text-muted); font-size: 12px;" class="mb-1">Piatto più venduto</p>
                    <p class="ff-display" style="font-size: 16px;">${s.topSellingItems[0]?.name || '—'}</p>
                </div>
            </div>
        `;
    } catch (error) {
        statsGrid.innerHTML = `<p style="color: var(--ff-accent);">${error.message}</p>`;
    }
}

// ---------- Tab filtro stato ----------
function renderStatusTabs() {
    const tabs = [
        { key: 'tutti', label: 'Tutti' },
        { key: 'ordinato', label: 'Ordinato' },
        { key: 'in_preparazione', label: 'In preparazione' },
        { key: 'in_consegna', label: 'In consegna' },
        { key: 'consegnato', label: 'Consegnato' }
    ];

    document.getElementById('status-tabs').innerHTML = tabs.map((t) => `
        <button type="button" class="ff-tab status-tab ${t.key === activeStatusFilter ? 'active' : ''}" data-status="${t.key}">${t.label}</button>
    `).join('');

    document.querySelectorAll('.status-tab').forEach((btn) => {
        btn.addEventListener('click', () => {
            activeStatusFilter = btn.dataset.status;
            document.querySelectorAll('.status-tab').forEach((b) => b.classList.remove('active'));
            btn.classList.add('active');
            loadOrders();
        });
    });
}

// ---------- Caricamento ordini ----------
async function loadOrders() {
    const listBox = document.getElementById('orders-list');
    const emptyMessage = document.getElementById('empty-orders-message');

    try {
        const statusQuery = activeStatusFilter !== 'tutti' ? `&status=${activeStatusFilter}` : '';
        const data = await apiRequest(`/orders/restaurant?restaurantId=${currentRestaurant._id}${statusQuery}`);
        const orders = data.orders;

        if (orders.length === 0) {
            listBox.innerHTML = '';
            emptyMessage.classList.remove('d-none');
            return;
        }

        emptyMessage.classList.add('d-none');
        listBox.innerHTML = orders.map((order) => renderOrderCard(order)).join('');

        document.querySelectorAll('.advance-status-btn').forEach((btn) => {
            btn.addEventListener('click', () => advanceStatus(btn.dataset.id, btn.dataset.nextStatus));
        });
    } catch (error) {
        listBox.innerHTML = `<p style="color: var(--ff-accent);">${error.message}</p>`;
    }
}

function formatDate(isoString) {
    const d = new Date(isoString);
    return d.toLocaleDateString('it-IT') + ', ' + d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
}

function getNextAction(order) {
    if (order.status === 'ordinato') {
        return { nextStatus: 'in_preparazione', label: 'Inizia preparazione' };
    }
    if (order.status === 'in_preparazione') {
        return order.deliveryType === 'ritiro'
            ? { nextStatus: 'consegnato', label: 'Segna come pronto/ritirato' }
            : { nextStatus: 'in_consegna', label: 'Invia in consegna' };
    }
    return null;
}

function renderOrderCard(order) {
    const itemsSummary = order.items.map((i) => `${i.quantity}x ${i.name}`).join(', ');
    const badgeClass = STATUS_BADGE_CLASS[order.status] || 'ff-badge-neutral';
    const statusLabel = STATUS_LABELS[order.status] || order.status;

    const deliveryLabel = order.deliveryType === 'domicilio'
        ? `<i class="bi bi-bicycle me-1"></i>Domicilio${order.deliveryAddress ? ' — ' + order.deliveryAddress : ''}`
        : `<i class="bi bi-shop me-1"></i>Ritiro in ristorante`;

    const nextAction = getNextAction(order);
    let actionHtml = '';
    if (nextAction) {
        actionHtml = `
            <button type="button" class="btn btn-ff-primary btn-sm mt-3 advance-status-btn" data-id="${order._id}" data-next-status="${nextAction.nextStatus}">
                ${nextAction.label}
            </button>
        `;
    } else if (order.status === 'in_consegna') {
        actionHtml = `<p class="mt-3 mb-0" style="color: var(--ff-text-muted); font-size: 13px;">In attesa che il cliente confermi la ricezione</p>`;
    }

    return `
        <div class="ff-card p-3">
            <div class="d-flex align-items-start justify-content-between flex-wrap gap-2">
                <div>
                    <p class="mb-1" style="color: var(--ff-text-muted); font-size: 13px;">${itemsSummary}</p>
                    <p class="mb-0" style="color: var(--ff-text-muted); font-size: 12px;">${formatDate(order.createdAt)}</p>
                </div>
                <div class="text-end">
                    <span class="${badgeClass}">${statusLabel}</span>
                    <p class="ff-card-price mt-2 mb-0">€ ${order.totalPrice.toFixed(2)}</p>
                </div>
            </div>
            <div class="mt-3 pt-3" style="border-top: 1px solid rgba(245, 241, 234, 0.08); font-size: 13px; color: var(--ff-text-muted);">
                ${deliveryLabel}
            </div>
            ${actionHtml}
        </div>
    `;
}

async function advanceStatus(orderId, nextStatus) {
    try {
        await apiRequest(`/orders/${orderId}/status`, { method: 'PUT', body: { status: nextStatus } });
        showToast('Stato ordine aggiornato.', 'success');
        loadOrders();
        loadStats();
    } catch (error) {
        showToast(error.message, 'error');
    }
}