// Il carrello può contenere piatti di PIÙ ristoranti: verranno raggruppati
// nella pagina carrello e trasformati in un ordine separato per ciascun ristorante,
// ma con un unico checkout/pagamento.
function addToCart(item) {
    const cart = getCart();

    const existing = cart.find((i) => i.menuItemId === item.menuItemId && i.restaurantId === item.restaurantId);
    if (existing) {
        existing.quantity += 1;
    } else {
        cart.push({ ...item, quantity: 1 });
    }

    localStorage.setItem('ff_cart', JSON.stringify(cart));
    renderNavbar();
    return true;
}

function updateCartQuantity(menuItemId, restaurantId, quantity) {
    let cart = getCart();
    if (quantity <= 0) {
        cart = cart.filter((i) => !(i.menuItemId === menuItemId && i.restaurantId === restaurantId));
    } else {
        const item = cart.find((i) => i.menuItemId === menuItemId && i.restaurantId === restaurantId);
        if (item) item.quantity = quantity;
    }
    localStorage.setItem('ff_cart', JSON.stringify(cart));
    renderNavbar();
}

function removeFromCart(menuItemId, restaurantId) {
    updateCartQuantity(menuItemId, restaurantId, 0);
}

// Rimuove dal carrello tutti i piatti di un ristorante (usato dopo che il suo ordine è confermato)
function removeRestaurantFromCart(restaurantId) {
    const cart = getCart().filter((i) => i.restaurantId !== restaurantId);
    localStorage.setItem('ff_cart', JSON.stringify(cart));
    renderNavbar();
}

function getCartTotal() {
    return getCart().reduce((sum, item) => sum + item.price * item.quantity, 0);
}

// Raggruppa il carrello per ristorante: ogni gruppo diventerà un ordine separato al checkout
function getCartGroups() {
    const cart = getCart();
    const groups = [];
    cart.forEach((item) => {
        let group = groups.find((g) => g.restaurantId === item.restaurantId);
        if (!group) {
            group = { restaurantId: item.restaurantId, restaurantName: item.restaurantName, items: [] };
            groups.push(group);
        }
        group.items.push(item);
    });
    return groups;
}