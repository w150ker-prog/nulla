let paymentMethod = 'carta_credito';
let groupStates = {}; // stato per-ristorante: consegna, mappa, coupon, ecc.
let addressDebounceTimers = {};

document.addEventListener('DOMContentLoaded', () => {
    const user = getUser();
    if (user && user.role === 'restaurant_owner') {
        window.location.href = 'dashboard-owner.html';
    }
});

function getOrInitState(rid) {
    if (!groupStates[rid]) {
        groupStates[rid] = {
            deliveryType: 'ritiro',
            numberOfPeople: 2,
            deliveryAddress: '',
            discountPercent: 0,
            couponCode: '',
            deliveryCost: 0,
            distanceKm: null,
            restaurantLocation: null,
            deliveryLocation: null,
            routeGeometry: null,
            map: null,
            markersLayer: null
        };
    }
    return groupStates[rid];
}

function groupTotal(group, state) {
    const subtotal = group.items.reduce((s, i) => s + i.price * i.quantity, 0);
    const discountAmount = subtotal * (state.discountPercent / 100);
    const deliveryCost = state.deliveryType === 'domicilio' ? (state.deliveryCost || 0) : 0;
    return { subtotal, discountAmount, deliveryCost, total: subtotal - discountAmount + deliveryCost };
}

function renderCartPage() {
    const groups = getCartGroups();
    const cartContent = document.getElementById('cart-content');
    const emptyMessage = document.getElementById('empty-cart-message');
    const hint = document.getElementById('multi-restaurant-hint');

    if (groups.length === 0) {
        cartContent.classList.add('d-none');
        emptyMessage.classList.remove('d-none');
        hint.classList.add('d-none');
        return;
    }

    cartContent.classList.remove('d-none');
    emptyMessage.classList.add('d-none');
    hint.classList.toggle('d-none', groups.length <= 1);

    document.getElementById('cart-groups').innerHTML = groups.map((g) => renderGroupCard(g, getOrInitState(g.restaurantId))).join('');

    attachGroupListeners(groups);
    updateReceipt(groups);
    updatePaymentAvailability(groups);

    // Se un ristorante aveva già una mappa mostrata, va ridisegnata: il re-render
    // ha sostituito il contenitore <div> a cui Leaflet era agganciato
    groups.forEach((g) => {
        const state = getOrInitState(g.restaurantId);
        if (state.deliveryType === 'domicilio' && state.distanceKm) {
            setTimeout(() => drawGroupMap(g.restaurantId), 0);
        }
    });
}

function renderGroupCard(group, state) {
    const rid = group.restaurantId;
    const { subtotal, discountAmount, deliveryCost, total } = groupTotal(group, state);

    const itemsHtml = group.items.map((item) => `
        <div class="d-flex align-items-center justify-content-between mb-2">
            <div>
                <p class="mb-0" style="font-weight: 500;">${item.name}</p>
                <p class="ff-card-price mb-0">€ ${item.price.toFixed(2)} cad.</p>
            </div>
            <div class="d-flex align-items-center gap-2">
                <button type="button" class="btn btn-ff-outline btn-sm qty-btn" data-rid="${rid}" data-id="${item.menuItemId}" data-delta="-1">−</button>
                <span style="min-width: 20px; text-align: center;">${item.quantity}</span>
                <button type="button" class="btn btn-ff-outline btn-sm qty-btn" data-rid="${rid}" data-id="${item.menuItemId}" data-delta="1">+</button>
                <button type="button" class="btn btn-ff-outline btn-sm ms-2 remove-btn" data-rid="${rid}" data-id="${item.menuItemId}" style="border-color: var(--ff-accent); color: var(--ff-accent);">
                    <i class="bi bi-trash"></i>
                </button>
            </div>
        </div>
    `).join('');

    return `
    <div class="ff-card p-3 mb-3" data-restaurant-id="${rid}">
        <p class="ff-display mb-3" style="font-size: 15px;"><i class="bi bi-shop me-2"></i>${group.restaurantName}</p>

        ${itemsHtml}

        <div class="d-flex justify-content-between mt-2 pt-2" style="border-top: 1px solid rgba(245,241,234,0.08); font-size: 13px; color: var(--ff-text-muted);">
            <span>Subtotale</span><span>€ ${subtotal.toFixed(2)}</span>
        </div>

        <div class="mt-3">
            <p style="font-size: 12px; color: var(--ff-text-muted);" class="mb-2">Modalità di consegna</p>
            <div class="d-flex gap-2 mb-2">
                <button type="button" class="ff-tab delivery-type-btn ${state.deliveryType === 'ritiro' ? 'active' : ''}" data-rid="${rid}" data-type="ritiro">Ritiro</button>
                <button type="button" class="ff-tab delivery-type-btn ${state.deliveryType === 'domicilio' ? 'active' : ''}" data-rid="${rid}" data-type="domicilio">Domicilio</button>
            </div>

            <div id="delivery-fields-${rid}" class="${state.deliveryType === 'domicilio' ? '' : 'd-none'}">
                <div class="mb-2">
                    <label style="font-size: 12px; color: var(--ff-text-muted);">Numero di persone (minimo 2)</label>
                    <input type="number" id="number-of-people-${rid}" min="2" value="${state.numberOfPeople || 2}" class="form-control ff-form-control">
                </div>
                <div class="mb-2">
                    <label style="font-size: 12px; color: var(--ff-text-muted);">Indirizzo di consegna</label>
                    <input type="text" id="delivery-address-${rid}" value="${state.deliveryAddress || ''}" class="form-control ff-form-control" placeholder="Via, numero civico, città">
                </div>
                <p id="delivery-preview-info-${rid}" class="mb-2 ${state.distanceKm ? '' : 'd-none'}" style="font-size: 11px; color: var(--ff-text-muted);">
                    ${state.distanceKm ? `Distanza: ${state.distanceKm} km — Costo consegna: € ${state.deliveryCost.toFixed(2)}` : ''}
                </p>
                <div id="delivery-map-${rid}" class="${state.distanceKm ? '' : 'd-none'}" style="height: 180px; border-radius: 6px; overflow: hidden;"></div>
            </div>

            <p style="font-size: 12px; color: var(--ff-text-muted);" class="mb-2 mt-3">Codice sconto</p>
            <div class="d-flex gap-2">
                <input type="text" id="coupon-input-${rid}" class="form-control ff-form-control" placeholder="Inserisci codice" value="${state.couponCode || ''}">
                <button type="button" class="btn btn-ff-outline apply-coupon-btn" data-rid="${rid}">Applica</button>
            </div>
            <p id="coupon-feedback-${rid}" class="mb-0 mt-2" style="font-size: 11px;"></p>
        </div>

        <div class="d-flex justify-content-between mt-3 pt-2" style="border-top: 1px solid rgba(245,241,234,0.08); font-weight: 500;">
            <span>Totale ${group.restaurantName}</span><span>€ ${total.toFixed(2)}</span>
        </div>
    </div>
    `;
}

function attachGroupListeners(groups) {
    document.querySelectorAll('.qty-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
            const item = getCart().find((i) => i.menuItemId === btn.dataset.id && i.restaurantId === btn.dataset.rid);
            if (!item) return;
            updateCartQuantity(btn.dataset.id, btn.dataset.rid, item.quantity + parseInt(btn.dataset.delta));
            renderCartPage();
        });
    });

    document.querySelectorAll('.remove-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
            removeFromCart(btn.dataset.id, btn.dataset.rid);
            renderCartPage();
        });
    });

    document.querySelectorAll('.delivery-type-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
            const rid = btn.dataset.rid;
            const state = getOrInitState(rid);
            state.deliveryType = btn.dataset.type;
            renderCartPage();
            if (state.deliveryType === 'domicilio' && state.distanceKm) {
                setTimeout(() => drawGroupMap(rid), 0);
            }
        });
    });

    document.querySelectorAll('.apply-coupon-btn').forEach((btn) => {
        btn.addEventListener('click', () => applyCoupon(btn.dataset.rid));
    });

    groups.forEach((g) => {
        const rid = g.restaurantId;

        const addressInput = document.getElementById(`delivery-address-${rid}`);
        if (addressInput) {
            addressInput.addEventListener('input', () => {
                const state = getOrInitState(rid);
                state.deliveryAddress = addressInput.value.trim();
                clearTimeout(addressDebounceTimers[rid]);

                if (state.deliveryAddress.length < 5) {
                    hideGroupPreview(rid);
                    return;
                }
                addressDebounceTimers[rid] = setTimeout(() => loadDeliveryPreview(rid, g.restaurantId, state.deliveryAddress), 700);
            });
        }

        const peopleInput = document.getElementById(`number-of-people-${rid}`);
        if (peopleInput) {
            peopleInput.addEventListener('input', () => {
                getOrInitState(rid).numberOfPeople = parseInt(peopleInput.value) || 2;
            });
        }

        const couponInput = document.getElementById(`coupon-input-${rid}`);
        if (couponInput) {
            couponInput.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    applyCoupon(rid);
                }
            });
        }
    });
}

// ---------- Mappa di anteprima consegna (una per ristorante) ----------
function hideGroupPreview(rid) {
    const info = document.getElementById(`delivery-preview-info-${rid}`);
    const mapBox = document.getElementById(`delivery-map-${rid}`);
    const state = getOrInitState(rid);
    state.distanceKm = null;
    state.deliveryCost = 0;
    if (info) info.classList.add('d-none');
    if (mapBox) mapBox.classList.add('d-none');
    updateReceipt(getCartGroups());
    updatePaymentAvailability(getCartGroups());
}

function initGroupMap(rid) {
    const state = getOrInitState(rid);
    state.map = L.map(`delivery-map-${rid}`, { zoomControl: false, attributionControl: true });
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 19
    }).addTo(state.map);
    state.map.setView([41.9028, 12.4964], 6);
    state.markersLayer = L.layerGroup().addTo(state.map);
}

function drawGroupMap(rid) {
    const state = getOrInitState(rid);
    if (!state.distanceKm || !state.restaurantLocation) return;

    const mapBox = document.getElementById(`delivery-map-${rid}`);
    const infoBox = document.getElementById(`delivery-preview-info-${rid}`);
    if (!mapBox || !infoBox) return;

    mapBox.classList.remove('d-none');
    infoBox.classList.remove('d-none');
    infoBox.textContent = `Distanza: ${state.distanceKm} km — Costo consegna: € ${state.deliveryCost.toFixed(2)}`;

    // Il contenitore <div> precedente è stato ricreato dal re-render: serve una nuova istanza Leaflet
    if (state.map) {
        state.map.remove();
        state.map = null;
    }
    initGroupMap(rid);
    state.map.invalidateSize();
    state.markersLayer.clearLayers();

    L.marker([state.restaurantLocation.lat, state.restaurantLocation.lon]).addTo(state.markersLayer).bindPopup(state.restaurantLocation.name);
    L.marker([state.deliveryLocation.lat, state.deliveryLocation.lon]).addTo(state.markersLayer).bindPopup('Indirizzo di consegna');
    const routeLine = L.polyline(state.routeGeometry, { color: '#E63928', weight: 4 }).addTo(state.markersLayer);
    state.map.fitBounds(routeLine.getBounds(), { padding: [24, 24] });
}

async function loadDeliveryPreview(rid, restaurantId, address) {
    const state = getOrInitState(rid);
    try {
        const params = new URLSearchParams({ restaurantId, address }).toString();
        const data = await apiRequest(`/orders/delivery-preview?${params}`);

        state.distanceKm = data.distanceKm;
        state.deliveryCost = data.deliveryCost;
        state.restaurantLocation = data.restaurantLocation;
        state.deliveryLocation = data.deliveryLocation;
        state.routeGeometry = data.routeGeometry;

        drawGroupMap(rid);
        updateReceipt(getCartGroups());
        updatePaymentAvailability(getCartGroups());
    } catch (error) {
        hideGroupPreview(rid);
    }
}

// ---------- Codice sconto ----------
async function applyCoupon(rid) {
    const input = document.getElementById(`coupon-input-${rid}`);
    const feedback = document.getElementById(`coupon-feedback-${rid}`);
    const code = input.value.trim();
    if (!code) return;

    const state = getOrInitState(rid);
    try {
        const data = await apiRequest(`/coupons/validate?code=${encodeURIComponent(code)}&restaurantId=${rid}`);
        state.discountPercent = data.discountPercent;
        state.couponCode = code;
        feedback.textContent = `Codice applicato: -${data.discountPercent}%`;
        feedback.style.color = '#8FCB6E';
    } catch (error) {
        state.discountPercent = 0;
        state.couponCode = '';
        feedback.textContent = error.message;
        feedback.style.color = 'var(--ff-accent)';
    }
    renderCartPage();
}

// ---------- Scontrino e disponibilità pagamento in contanti ----------
function updateReceipt(groups) {
    let linesHtml = '';
    let grandTotal = 0;

    groups.forEach((g) => {
        const state = getOrInitState(g.restaurantId);
        const { subtotal, discountAmount, deliveryCost, total } = groupTotal(g, state);
        grandTotal += total;

        linesHtml += `<div class="ff-receipt-line" style="font-weight: 500;"><span>${g.restaurantName}</span><span>${total.toFixed(2)}</span></div>`;
        g.items.forEach((item) => {
            linesHtml += `<div class="ff-receipt-line" style="font-size: 12px; color: var(--ff-text-muted);"><span>${item.quantity}x ${item.name}</span><span>${(item.price * item.quantity).toFixed(2)}</span></div>`;
        });
        if (state.discountPercent > 0) {
            linesHtml += `<div class="ff-receipt-line" style="font-size: 12px; color: #8FCB6E;"><span>Sconto (${state.discountPercent}%)</span><span>-${discountAmount.toFixed(2)}</span></div>`;
        }
        if (deliveryCost > 0) {
            linesHtml += `<div class="ff-receipt-line" style="font-size: 12px; color: var(--ff-text-muted);"><span>Consegna</span><span>${deliveryCost.toFixed(2)}</span></div>`;
        }
    });

    document.getElementById('receipt-lines').innerHTML = linesHtml;
    document.getElementById('receipt-total').textContent = `€ ${grandTotal.toFixed(2)}`;
}

// Il contante è consentito solo se OGNI ristorante (ogni ordine separato) è sotto i 20€,
// perché il backend applica il limite per singolo ordine, non sul totale combinato.
function updatePaymentAvailability(groups) {
    const cashBtn = document.getElementById('cash-payment-btn');
    const note = document.getElementById('cash-limit-note');

    const allUnder20 = groups.every((g) => groupTotal(g, getOrInitState(g.restaurantId)).total < 20);

    cashBtn.classList.toggle('d-none', !allUnder20);
    note.classList.toggle('d-none', allUnder20);

    if (!allUnder20 && paymentMethod === 'contanti') {
        paymentMethod = 'carta_credito';
        document.querySelectorAll('.payment-method-btn').forEach((b) => b.classList.remove('active'));
        document.querySelector('.payment-method-btn[data-method="carta_credito"]').classList.add('active');
        document.getElementById('card-fields').classList.remove('d-none');
    }
}

// ---------- Selettore metodo di pagamento ----------
document.querySelectorAll('.payment-method-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
        paymentMethod = btn.dataset.method;
        document.querySelectorAll('.payment-method-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        document.getElementById('card-fields').classList.toggle('d-none', paymentMethod === 'contanti');
    });
});

// ---------- Validazione carta (solo lato client, dati fittizi: non vengono mai inviati al backend) ----------
function validateCardFields() {
    const number = document.getElementById('card-number').value.replace(/\s/g, '');
    const expiry = document.getElementById('card-expiry').value.trim();
    const cvv = document.getElementById('card-cvv').value.trim();

    if (!/^\d{13,19}$/.test(number)) {
        return 'Numero carta non valido.';
    }
    const expiryMatch = expiry.match(/^(\d{2})\/(\d{2})$/);
    if (!expiryMatch || parseInt(expiryMatch[1]) < 1 || parseInt(expiryMatch[1]) > 12) {
        return 'Data di scadenza non valida (formato MM/AA).';
    }
    if (!/^\d{3}$/.test(cvv)) {
        return 'CVV non valido.';
    }
    return null;
}

document.getElementById('card-number').addEventListener('input', (e) => {
    const digits = e.target.value.replace(/\D/g, '').slice(0, 19);
    e.target.value = digits.replace(/(.{4})/g, '$1 ').trim();
});

document.getElementById('card-expiry').addEventListener('input', (e) => {
    const digits = e.target.value.replace(/\D/g, '').slice(0, 4);
    e.target.value = digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
});

// ---------- Conferma ordine: un POST /orders per ogni ristorante nel carrello ----------
document.getElementById('confirm-order-btn').addEventListener('click', async () => {
    const errorBox = document.getElementById('order-error');
    errorBox.classList.add('d-none');

    if (!isLoggedIn()) {
        showToast('Devi accedere per completare l\'ordine.', 'error');
        window.location.href = 'login.html';
        return;
    }

    const groups = getCartGroups();
    if (groups.length === 0) return;

    if (paymentMethod !== 'contanti') {
        const cardError = validateCardFields();
        if (cardError) {
            errorBox.textContent = cardError;
            errorBox.classList.remove('d-none');
            return;
        }
    }

    for (const g of groups) {
        const state = getOrInitState(g.restaurantId);
        if (state.deliveryType === 'domicilio') {
            if (!state.numberOfPeople || state.numberOfPeople < 2) {
                errorBox.textContent = `${g.restaurantName}: la consegna a domicilio richiede almeno 2 persone.`;
                errorBox.classList.remove('d-none');
                return;
            }
            if (!state.deliveryAddress) {
                errorBox.textContent = `${g.restaurantName}: inserisci un indirizzo di consegna.`;
                errorBox.classList.remove('d-none');
                return;
            }
        }
    }

    const confirmBtn = document.getElementById('confirm-order-btn');
    confirmBtn.disabled = true;
    confirmBtn.textContent = 'Conferma in corso...';

    let confirmedCount = 0;
    try {
        for (const g of groups) {
            const state = getOrInitState(g.restaurantId);
            const payload = {
                restaurantId: g.restaurantId,
                items: g.items.map((i) => ({ menuItemId: i.menuItemId, quantity: i.quantity })),
                deliveryType: state.deliveryType,
                paymentMethod
            };
            if (state.deliveryType === 'domicilio') {
                payload.numberOfPeople = state.numberOfPeople;
                payload.deliveryAddress = state.deliveryAddress;
            }
            if (state.couponCode) {
                payload.couponCode = state.couponCode;
            }

            await apiRequest('/orders', { method: 'POST', body: payload });
            confirmedCount++;
            removeRestaurantFromCart(g.restaurantId); // tolto dal carrello appena il suo ordine va a buon fine
        }

        showToast(confirmedCount > 1 ? `${confirmedCount} ordini confermati!` : 'Ordine confermato!', 'success');
        setTimeout(() => { window.location.href = 'orders.html'; }, 1200);
    } catch (error) {
        errorBox.textContent = confirmedCount > 0
            ? `${confirmedCount} ordine/i già confermato/i con successo. Errore sul resto: ${error.message}`
            : error.message;
        errorBox.classList.remove('d-none');
        confirmBtn.disabled = false;
        confirmBtn.textContent = 'Conferma ordine';
        renderCartPage();
    }
});

renderCartPage();