function getCart() {
    const raw = localStorage.getItem('ff_cart');
    return raw ? JSON.parse(raw) : [];
}

function getCartCount() {
    return getCart().reduce((sum, item) => sum + item.quantity, 0);
}

function renderNavbar() {
    const container = document.getElementById('ff-navbar');
    if (!container) return;

    const user = getUser();
    const cartCount = getCartCount();
    const hasFiltersPanel = !!document.getElementById('advanced-filters-panel');

    let rightSide = '';

    if (user) {
        if (user.role === 'restaurant_owner') {
            rightSide = `
                <a href="dashboard-owner.html">Il mio ristorante</a>
                <a href="orders-owner.html" class="ff-cart-icon" id="new-orders-link">
                    Ordini
                    <span id="new-orders-badge" class="ff-cart-badge d-none">0</span>
                </a>
                <a href="account.html" title="Il mio account"><i class="bi bi-person-circle ff-icon-lg"></i></a>
            `;
        } else {
            rightSide = `
                <a href="orders.html">I miei ordini</a>
                <a href="cart.html" class="ff-cart-icon">
                    <i class="bi bi-cart3 ff-icon-lg"></i>
                    ${cartCount > 0 ? `<span class="ff-cart-badge">${cartCount}</span>` : ''}
                </a>
                <a href="account.html" title="Il mio account"><i class="bi bi-person-circle ff-icon-lg"></i></a>
            `;
        }
    }else {
        rightSide = `
            <a href="cart.html" class="ff-cart-icon">
                <i class="bi bi-cart3 ff-icon-lg"></i>
                ${cartCount > 0 ? `<span class="ff-cart-badge">${cartCount}</span>` : ''}
            </a>
            <a href="login.html" title="Accedi o registrati"><i class="bi bi-person-circle ff-icon-lg"></i></a>
        `;
    }

    container.innerHTML = `
        <nav class="ff-navbar">
            <div class="container d-flex align-items-center gap-3">
                <a href="index.html" class="ff-logo ff-display d-flex align-items-center gap-2" style="flex-shrink:0;">
                    <svg width="24" height="24" viewBox="0 0 100 100">
                        <circle cx="50" cy="50" r="46" fill="#F2A93B"></circle>
                        <path d="M35 30 L35 55 M30 30 L30 45 M40 30 L40 45 M32 45 L38 45 L36 70 L34 70 Z" stroke="#1C1B19" stroke-width="5" fill="none" stroke-linecap="round"></path>
                        <path d="M62 30 C58 38 58 46 62 50 L62 70" stroke="#1C1B19" stroke-width="5" fill="none" stroke-linecap="round"></path>
                    </svg>
                    <span class="logo-text">FASTFOOD</span>
                </a>

                <div class="ff-navbar-search">
                    <i class="bi bi-search" style="color: var(--ff-text-muted); font-size: 13px;"></i>
                    <input type="text" id="navbar-search-input" placeholder="Cerca ristoranti o piatti...">
                </div>

                ${hasFiltersPanel ? `
                    <button type="button" class="ff-filter-toggle" id="navbar-filter-toggle">
                        <i class="bi bi-sliders"></i>Filtri
                    </button>
                ` : `
                    <button type="button" class="btn btn-ff-primary btn-sm" id="navbar-search-btn" style="white-space: nowrap;">
                        <i class="bi bi-search"></i> Cerca
                    </button>
                `}

                <div id="navbar-right-actions" class="d-flex align-items-center gap-3" style="margin-left: auto; flex-shrink:0;">
                    ${rightSide}
                </div>
            </div>
        </nav>
    `;

    // ---------- Ricerca dalla navbar ----------
    const searchInput = document.getElementById('navbar-search-input');
    const runSearchFromNavbar = () => {
        const query = searchInput.value.trim();
        if (typeof runUnifiedSearch === 'function' && document.getElementById('restaurants-grid')) {
            // Siamo già in index.html: eseguiamo la ricerca sul posto
            const homeSearchInput = document.getElementById('home-search-sync');
            if (homeSearchInput) homeSearchInput.value = query;
            runUnifiedSearch(query);
        } else {
            // Altra pagina: andiamo in home con la query nell'URL
            window.location.href = `index.html?q=${encodeURIComponent(query)}`;
        }
    };
    const isHomePage = !!document.getElementById('restaurants-grid');

    let navbarSearchDebounce;
    searchInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') runSearchFromNavbar();
    });

    if (isHomePage) {
        searchInput.addEventListener('input', () => {
            clearTimeout(navbarSearchDebounce);
            navbarSearchDebounce = setTimeout(runSearchFromNavbar, 400);
        });
    }

    // Se arriviamo in home con ?q=... nell'URL, precompiliamo la barra
    const urlParams = new URLSearchParams(window.location.search);
    const initialQuery = urlParams.get('q');
    if (initialQuery) {
        searchInput.value = initialQuery;
    }

    // ---------- Toggle pannello filtri avanzati ----------
    const filterToggle = document.getElementById('navbar-filter-toggle');
    if (filterToggle) {
        filterToggle.addEventListener('click', () => {
            const panel = document.getElementById('advanced-filters-panel');
            panel.classList.toggle('d-none');
            filterToggle.classList.toggle('active');
            if (typeof updateOffersVisibility === 'function') updateOffersVisibility();
        });
    }

    const searchBtn = document.getElementById('navbar-search-btn');
    if (searchBtn) {
        searchBtn.addEventListener('click', runSearchFromNavbar);
    }

    if (user && user.role === 'restaurant_owner') {
        loadNewOrdersBadge();
    }

    renderTabbar(user);

    // Segnala alle altre pagine che la navbar (con la barra di ricerca) è pronta
    document.dispatchEvent(new Event('ff:navbar-ready'));
}

async function loadNewOrdersBadge() {
    try {
        const data = await apiRequest('/orders/pending-count');
        const badge = document.getElementById('new-orders-badge');
        if (!badge) return;
        if (data.count > 0) {
            badge.textContent = data.count;
            badge.classList.remove('d-none');
        }
    } catch (error) {
        // silenzioso
    }
}

function renderTabbar(user) {
    const container = document.getElementById('ff-tabbar');
    if (!container) return;

    const currentPage = window.location.pathname.split('/').pop();
    const cartCount = getCartCount();

    let ordersHref = null;
    let ordersActive = false;
    if (user) {
        ordersHref = user.role === 'restaurant_owner' ? 'orders-owner.html' : 'orders.html';
        ordersActive = currentPage === ordersHref;
    }

    const accountHref = user ? 'account.html' : 'login.html';
    const accountActive = currentPage === 'account.html' || (!user && (currentPage === 'login.html' || currentPage === 'register.html'));

    // Il ristoratore non ha un carrello: al suo posto mostriamo la gestione ristorante
    const middleLeftItem = (user && user.role === 'restaurant_owner')
        ? `<a href="dashboard-owner.html" class="ff-tabbar-item ${currentPage === 'dashboard-owner.html' ? 'active' : ''}">
               <i class="bi bi-shop"></i>Ristorante
           </a>`
        : `<a href="cart.html" class="ff-tabbar-item ${currentPage === 'cart.html' ? 'active' : ''}" style="position: relative;">
               <i class="bi bi-cart3"></i>Carrello
               ${cartCount > 0 ? `<span class="ff-cart-badge" style="top: -2px; right: 6px;">${cartCount}</span>` : ''}
           </a>`;

    container.innerHTML = `
        <a href="index.html" class="ff-tabbar-item ${currentPage === 'index.html' ? 'active' : ''}">
            <i class="bi bi-house"></i>Home
        </a>
        ${middleLeftItem}
        <a href="${ordersHref || 'login.html'}" class="ff-tabbar-item ${ordersActive ? 'active' : ''}">
            <i class="bi bi-receipt"></i>Ordini
        </a>
        <a href="${accountHref}" class="ff-tabbar-item ${accountActive ? 'active' : ''}">
            <i class="bi bi-person"></i>Account
        </a>
    `;
}


document.addEventListener('DOMContentLoaded', renderNavbar);

// Dropdown personalizzato per la selezione del ristorante attivo.
// Sostituisce il <select> nativo: il "guscio" chiuso si stilizza via CSS,
// ma il menu aperto di un <select> è disegnato dal sistema operativo e non è personalizzabile.
function initRestaurantDropdown({ wrapperId, triggerId, labelId, menuId, restaurants, currentId, onSelect }) {
    const wrapper = document.getElementById(wrapperId);
    const trigger = document.getElementById(triggerId);
    const label = document.getElementById(labelId);
    const menu = document.getElementById(menuId);

    if (restaurants.length <= 1) {
        wrapper.classList.add('d-none');
        return;
    }
    wrapper.classList.remove('d-none');

    const current = restaurants.find((r) => r._id === currentId) || restaurants[0];
    label.textContent = current.name;

    menu.innerHTML = restaurants.map((r) => `
        <div class="ff-dropdown-option ${r._id === current._id ? 'active' : ''}" data-id="${r._id}">${r.name}</div>
    `).join('');

    function closeMenu() {
        menu.classList.add('d-none');
        wrapper.classList.remove('open');
        document.removeEventListener('click', outsideClick);
    }
    function openMenu() {
        menu.classList.remove('d-none');
        wrapper.classList.add('open');
        document.addEventListener('click', outsideClick);
    }
    function outsideClick(e) {
        if (!wrapper.contains(e.target)) closeMenu();
    }

    menu.querySelectorAll('.ff-dropdown-option').forEach((opt) => {
        opt.addEventListener('click', () => {
            const selected = restaurants.find((r) => r._id === opt.dataset.id);
            label.textContent = selected.name;
            menu.querySelectorAll('.ff-dropdown-option').forEach((o) => o.classList.remove('active'));
            opt.classList.add('active');
            closeMenu();
            onSelect(selected);
        });
    });

    // Cloniamo il trigger per evitare di accumulare listener se la funzione viene richiamata più volte
    const newTrigger = trigger.cloneNode(true);
    trigger.replaceWith(newTrigger);
    newTrigger.addEventListener('click', (e) => {
        e.stopPropagation();
        menu.classList.contains('d-none') ? openMenu() : closeMenu();
    });
}

