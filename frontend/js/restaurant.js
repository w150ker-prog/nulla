const params = new URLSearchParams(window.location.search);
const restaurantId = params.get('id');
const currentViewer = getUser();

if (!restaurantId) {
    window.location.href = 'index.html';
}

let allMenuItems = [];
let activeCategory = 'Tutti';

async function loadRestaurantInfo() {
    try {
        const data = await apiRequest(`/restaurants/${restaurantId}`);
        document.getElementById('rest-name').textContent = data.restaurant.name;
        document.getElementById('rest-address').textContent = data.restaurant.address;
        document.getElementById('rest-phone').textContent = data.restaurant.phone;

        const photoContainer = document.getElementById('rest-photo-container');
        photoContainer.innerHTML = data.restaurant.photo
            ? `<img src="${data.restaurant.photo}" style="width:100%; max-height:200px; object-fit:cover; border-radius:8px;">`
            : '';
    } catch (error) {
        document.getElementById('rest-name').textContent = 'Ristorante non trovato';
    }
}

async function loadMenu() {
    const grid = document.getElementById('menu-grid');
    try {
        const data = await apiRequest(`/menu/restaurant/${restaurantId}`);
        allMenuItems = data.menuItems;
        renderCategoryTabs();
        renderMenu();
    } catch (error) {
        grid.innerHTML = `<p style="color: var(--ff-accent);">${error.message}</p>`;
    }
}

function renderCategoryTabs() {
    const categories = ['Tutti', ...new Set(allMenuItems.map((i) => i.category).filter(Boolean))];
    const tabsBox = document.getElementById('category-tabs');

    tabsBox.innerHTML = categories.map((cat) => `
        <button type="button" class="ff-tab category-tab ${cat === activeCategory ? 'active' : ''}" data-category="${cat}">${cat}</button>
    `).join('');

    document.querySelectorAll('.category-tab').forEach((btn) => {
        btn.addEventListener('click', () => {
            activeCategory = btn.dataset.category;
            document.querySelectorAll('.category-tab').forEach((b) => b.classList.remove('active'));
            btn.classList.add('active');
            renderMenu();
        });
    });
}

function renderMenu() {
    const grid = document.getElementById('menu-grid');
    const filtered = activeCategory === 'Tutti'
        ? allMenuItems
        : allMenuItems.filter((i) => i.category === activeCategory);

    if (filtered.length === 0) {
        grid.innerHTML = `<p style="color: var(--ff-text-muted);">Nessun piatto in questa categoria.</p>`;
        return;
    }

    grid.innerHTML = filtered.map((item) => {
        const hasRecipeInfo = (item.ingredients && item.ingredients.length > 0) || item.instructions;

        return `
        <div class="col-md-4">
            <div class="ff-card">
                <div class="ff-card-img" style="${item.photo ? `background-image:url('${item.photo}')` : ''}">
                    ${item.photo ? '' : '<i class="bi bi-egg-fried"></i>'}
                </div>
                <div class="ff-card-body">
                    <p class="ff-card-title">${item.name}</p>
                    ${item.allergens && item.allergens.length > 0
                        ? `<p style="color: var(--ff-text-muted); font-size: 11px; margin-bottom: 6px;">Allergeni: ${item.allergens.join(', ')}</p>`
                        : ''}
                    <div class="d-flex justify-content-between align-items-center mt-2">
                        <span class="ff-card-price">€ ${item.price.toFixed(2)}</span>
                        ${currentViewer && currentViewer.role === 'restaurant_owner'
                            ? ''
                            : `<button type="button" class="btn btn-ff-primary btn-sm add-to-cart-btn" data-id="${item._id}">
                                <i class="bi bi-plus-lg"></i>
                            </button>`
                        }
                    </div>

                    ${hasRecipeInfo ? `
                        <button type="button" class="ff-recipe-toggle" data-id="${item._id}">
                            <i class="bi bi-chevron-down"></i>Ingredienti e procedimento
                        </button>
                        <div class="ff-recipe-panel" id="recipe-panel-${item._id}">
                            <div class="ff-recipe-panel-inner">
                                ${item.ingredients && item.ingredients.length > 0 ? `
                                    <h6>Ingredienti</h6>
                                    <p class="mb-0">${item.ingredients.join(', ')}</p>
                                ` : ''}
                                ${item.instructions ? `
                                    <h6>Procedimento</h6>
                                    <p class="mb-0">${item.instructions}</p>
                                ` : ''}
                            </div>
                        </div>
                    ` : ''}
                </div>
            </div>
        </div>
        `;
    }).join('');

    document.querySelectorAll('.add-to-cart-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
            const item = filtered.find((i) => i._id === btn.dataset.id);
            const added = addToCart({
                menuItemId: item._id,
                name: item.name,
                price: item.price,
                restaurantId: restaurantId,
                restaurantName: document.getElementById('rest-name').textContent
            });
            if (added) {
                btn.innerHTML = '<i class="bi bi-check-lg"></i>';
                setTimeout(() => { btn.innerHTML = '<i class="bi bi-plus-lg"></i>'; }, 800);
            }
        });
    });

    document.querySelectorAll('.ff-recipe-toggle').forEach((btn) => {
        btn.addEventListener('click', () => {
            const panel = document.getElementById(`recipe-panel-${btn.dataset.id}`);
            panel.classList.toggle('open');
            btn.classList.toggle('open');
        });
    });
}

loadRestaurantInfo();
loadMenu();