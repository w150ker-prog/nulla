// ---------- Guardia di accesso: solo client loggati ----------
document.addEventListener('DOMContentLoaded', () => {
    const user = getUser();
    if (!user || user.role !== 'client') {
        window.location.href = 'login.html';
        return;
    }
    loadOrders();
});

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

// Formatta una data ISO in "dd/mm/yyyy, hh:mm"
function formatDate(isoString) {
    const d = new Date(isoString);
    return d.toLocaleDateString('it-IT') + ', ' + d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
}

async function loadOrders() {
    const listBox = document.getElementById('orders-list');
    const emptyMessage = document.getElementById('empty-orders-message');

    try {
        const data = await apiRequest('/orders/me');
        const orders = data.orders;

        if (orders.length === 0) {
            listBox.classList.add('d-none');
            emptyMessage.classList.remove('d-none');
            return;
        }

        listBox.classList.remove('d-none');
        emptyMessage.classList.add('d-none');

        // Renderizziamo subito gli ordini con i dati che abbiamo,
        // poi per ognuno recuperiamo in modo asincrono il tempo di attesa.
        listBox.innerHTML = orders.map((order) => renderOrderCard(order)).join('');

        orders
            .filter((order) => order.status !== 'consegnato')
            .forEach((order) => loadWaitTime(order._id));

        document.querySelectorAll('.confirm-delivery-btn').forEach((btn) => {
            btn.addEventListener('click', () => confirmDelivery(btn.dataset.id));
        });
    } catch (error) {
        listBox.innerHTML = `<p class="text-center" style="color: var(--ff-accent);">${error.message}</p>`;
    }
}

function renderOrderCard(order) {
    const restaurantName = order.restaurant?.name || 'Ristorante';
    const itemsSummary = order.items.map((i) => `${i.quantity}x ${i.name}`).join(', ');
    const badgeClass = STATUS_BADGE_CLASS[order.status] || 'ff-badge-neutral';
    const statusLabel = STATUS_LABELS[order.status] || order.status;

    const deliveryLabel = order.deliveryType === 'domicilio'
        ? `<i class="bi bi-bicycle me-1"></i>Consegna a domicilio${order.deliveryAddress ? ' — ' + order.deliveryAddress : ''}`
        : `<i class="bi bi-shop me-1"></i>Ritiro in ristorante`;

    // Il cliente può confermare la ricezione solo se l'ordine è "in_consegna" e a domicilio
    const showConfirmButton = order.status === 'in_consegna' && order.deliveryType === 'domicilio';

    return `
        <div class="ff-card p-3" data-order-id="${order._id}">
            <div class="d-flex align-items-start justify-content-between flex-wrap gap-2">
                <div>
                    <p class="mb-1" style="font-weight: 500;">${restaurantName}</p>
                    <p class="mb-1" style="color: var(--ff-text-muted); font-size: 13px;">${itemsSummary}</p>
                    <p class="mb-0" style="color: var(--ff-text-muted); font-size: 12px;">${formatDate(order.createdAt)}</p>
                </div>
                <div class="text-end">
                    <span class="${badgeClass}">${statusLabel}</span>
                    <p class="ff-card-price mt-2 mb-0">€ ${order.totalPrice.toFixed(2)}</p>
                </div>
            </div>

            <div class="d-flex align-items-center justify-content-between flex-wrap gap-2 mt-3 pt-3" style="border-top: 1px solid rgba(245, 241, 234, 0.08);">
                <p class="mb-0" style="color: var(--ff-text-muted); font-size: 13px;">${deliveryLabel}</p>
                <p class="mb-0 wait-time" data-order-id="${order._id}" style="color: var(--ff-text-muted); font-size: 13px;"></p>
            </div>

            ${showConfirmButton ? `
                <button type="button" class="btn btn-ff-primary btn-sm mt-3 confirm-delivery-btn" data-id="${order._id}">
                    Ho ricevuto l'ordine
                </button>
            ` : ''}
        </div>
    `;
}

async function loadWaitTime(orderId) {
    const target = document.querySelector(`.wait-time[data-order-id="${orderId}"]`);
    if (!target) return;

    try {
        const data = await apiRequest(`/orders/${orderId}/wait-time`);
        target.innerHTML = `<i class="bi bi-clock me-1"></i>Tempo stimato: ${data.estimatedMinutes} min`;
    } catch (error) {
        // Se la stima non è disponibile non blocchiamo la visualizzazione dell'ordine
        target.innerHTML = '';
    }
}

async function confirmDelivery(orderId) {
    try {
        await apiRequest(`/orders/${orderId}/delivered`, { method: 'PUT' });
        showToast('Ordine confermato come ricevuto!', 'success');
        loadOrders();
    } catch (error) {
        showToast(error.message, 'error');
    }
}