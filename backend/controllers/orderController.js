const Order = require('../models/order');
const MenuItem = require('../models/menuItem');
const Restaurant = require('../models/restaurant');
const WAIT_TIME_PER_ORDER_MINUTES = 10; // costante configurabile per la stima della coda
const { geocodeAddress, getRoute, calculateDeliveryCost } = require('../utils/geo');// POST /api/orders  (client)
const Coupon = require('../models/coupon');
exports.createOrder = async (req, res) => {
    try {
        const { restaurantId, items, deliveryType, numberOfPeople, deliveryAddress, paymentMethod } = req.body;

        if (!items || items.length === 0) {
            return res.status(400).json({ success: false, message: 'Il carrello è vuoto' });
        }

        if (!paymentMethod || !['carta_credito', 'carta_prepagata', 'contanti'].includes(paymentMethod)) {
            return res.status(400).json({ success: false, message: 'Seleziona un metodo di pagamento valido' });
        }

        if (deliveryType === 'domicilio' && (!numberOfPeople || numberOfPeople < 2)) {
            return res.status(400).json({
                success: false,
                message: 'La consegna a domicilio è disponibile solo per ordini di almeno 2 persone'
            });
        }

        const orderItems = [];
        let totalPrice = 0;

        for (const it of items) {
            const menuItem = await MenuItem.findOne({
                _id: it.menuItemId,
                restaurant: restaurantId,
                available: true
            });
            if (!menuItem) {
                return res.status(404).json({ success: false, message: `Piatto non disponibile: ${it.menuItemId}` });
            }
            const quantity = it.quantity || 1;
            orderItems.push({
                menuItem: menuItem._id,
                name: menuItem.name,
                price: menuItem.price,
                quantity
            });
            totalPrice += menuItem.price * quantity;
        }


        let appliedCoupon = null;
        let discountAmount = 0;

        if (req.body.couponCode) {
            const coupon = await Coupon.findOne({
                code: req.body.couponCode.trim().toUpperCase(),
                restaurant: restaurantId,
                active: true
            });

            if (!coupon) {
                return res.status(400).json({ success: false, message: 'Codice sconto non valido' });
            }
            if (coupon.expiresAt && coupon.expiresAt < new Date()) {
                return res.status(400).json({ success: false, message: 'Codice sconto scaduto' });
            }
            if (coupon.maxUses !== null && coupon.usedCount >= coupon.maxUses) {
                return res.status(400).json({ success: false, message: 'Codice sconto esaurito' });
            }

            discountAmount = Math.round(totalPrice * (coupon.discountPercent / 100) * 100) / 100;
            appliedCoupon = { code: coupon.code, discountPercent: coupon.discountPercent, discountAmount };

            coupon.usedCount += 1;
            await coupon.save();
        }

        totalPrice -= discountAmount; // lo sconto si applica sul subtotale piatti, non sul costo di consegna


        let deliveryCost = 0;
        let distanceKm = null;

        if (deliveryType === 'domicilio') {
            const restaurant = await Restaurant.findById(restaurantId);
            if (!restaurant || !restaurant.location) {
                return res.status(400).json({ success: false, message: 'Il ristorante non ha coordinate valide per calcolare la consegna' });
            }

            let deliveryLocation;
            try {
                deliveryLocation = await geocodeAddress(deliveryAddress);
            } catch (error) {
                return res.status(400).json({ success: false, message: 'Indirizzo di consegna non trovato' });
            }

            const route = await getRoute(restaurant.location, deliveryLocation);
            distanceKm = route.distanceKm;
            deliveryCost = calculateDeliveryCost(distanceKm);
        }

        const finalTotal = totalPrice + deliveryCost;
        if (paymentMethod === 'contanti' && finalTotal >= 20) {
            return res.status(400).json({
                success: false,
                message: 'Il pagamento in contanti è disponibile solo per ordini sotto i 20€'
            });
        }

        const order = await Order.create({
            user: req.user._id,
            restaurant: restaurantId,
            items: orderItems,
            totalPrice: totalPrice + deliveryCost,
            deliveryType,
            numberOfPeople: numberOfPeople || 1,
            deliveryAddress,
            deliveryCost,
            distanceKm,
            paymentMethod,
            appliedCoupon
        });

        res.status(201).json({ success: true, order });
    } catch (error) {
        res.status(400).json({ success: false, message: error.message });
    }
};

// GET /api/orders/delivery-preview  (client) - anteprima distanza/costo/percorso PRIMA di confermare l'ordine
exports.previewDelivery = async (req, res) => {
    try {
        const { restaurantId, address } = req.query;

        if (!restaurantId || !address) {
            return res.status(400).json({ success: false, message: 'restaurantId e address sono obbligatori' });
        }

        const restaurant = await Restaurant.findById(restaurantId);
        if (!restaurant || !restaurant.location) {
            return res.status(400).json({ success: false, message: 'Il ristorante non ha coordinate valide' });
        }

        let deliveryLocation;
        try {
            deliveryLocation = await geocodeAddress(address);
        } catch (error) {
            return res.status(400).json({ success: false, message: 'Indirizzo non trovato' });
        }

        const route = await getRoute(restaurant.location, deliveryLocation);
        const deliveryCost = calculateDeliveryCost(route.distanceKm);

        res.status(200).json({
            success: true,
            restaurantLocation: { lat: restaurant.location.lat, lon: restaurant.location.lon, name: restaurant.name },
            deliveryLocation,
            distanceKm: Math.round(route.distanceKm * 10) / 10,
            deliveryCost,
            routeGeometry: route.geometry,
            routeIsFallback: route.isFallback
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// GET /api/orders/me  (client) - i propri ordini, presenti e passati
exports.getMyOrders = async (req, res) => {
    try {
        const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 }).populate('restaurant', 'name address');
        res.status(200).json({ success: true, count: orders.length, orders });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// GET /api/orders/restaurant  (restaurant_owner) - ordini del proprio ristorante
exports.getRestaurantOrders = async (req, res) => {
    try {
        const { restaurantId, status } = req.query;
        if (!restaurantId) {
            return res.status(400).json({ success: false, message: 'Specifica il ristorante (restaurantId)' });
        }

        const restaurant = await Restaurant.findOne({ _id: restaurantId, owner: req.user._id });
        if (!restaurant) {
            return res.status(404).json({ success: false, message: 'Ristorante non trovato o non di tua proprietà' });
        }

        const filter = { restaurant: restaurant._id };
        if (status) filter.status = status;

        const orders = await Order.find(filter).sort({ createdAt: 1 });
        res.status(200).json({ success: true, count: orders.length, orders });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// GET /api/orders/:id/wait-time  (pubblica/client) - stima tempo di attesa per ritiro
const AVERAGE_DELIVERY_SPEED_KMH = 30; // velocità media stimata per il calcolo del tempo di percorrenza

// GET /api/orders/:id/wait-time  (client) - stima tempo di attesa (ritiro o consegna a domicilio)
exports.getWaitTime = async (req, res) => {
    try {
        const order = await Order.findById(req.params.id);
        if (!order) {
            return res.status(404).json({ success: false, message: 'Ordine non trovato' });
        }

        // Tempo di preparazione: comune a entrambe le modalità, dipende dagli ordini in coda nel ristorante
        const queueCount = await Order.countDocuments({
            restaurant: order.restaurant,
            status: { $in: ['ordinato', 'in_preparazione'] },
            createdAt: { $lte: order.createdAt }
        });
        const preparationMinutes = queueCount * WAIT_TIME_PER_ORDER_MINUTES;

        if (order.deliveryType === 'ritiro') {
            return res.status(200).json({
                success: true,
                deliveryType: 'ritiro',
                queuePosition: queueCount,
                estimatedMinutes: preparationMinutes
            });
        }

        // Consegna a domicilio: preparazione + tempo di percorrenza stimato in base alla distanza
        const travelMinutes = order.distanceKm
            ? Math.round((order.distanceKm / AVERAGE_DELIVERY_SPEED_KMH) * 60)
            : 0;

        res.status(200).json({
            success: true,
            deliveryType: 'domicilio',
            queuePosition: queueCount,
            preparationMinutes,
            travelMinutes,
            estimatedMinutes: preparationMinutes + travelMinutes
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// PUT /api/orders/:id/status  (restaurant_owner) - avanza lo stato dell'ordine
exports.updateOrderStatus = async (req, res) => {
    try {
        const order = await Order.findById(req.params.id);
        if (!order) {
            return res.status(404).json({ success: false, message: 'Ordine non trovato' });
        }

        const restaurant = await Restaurant.findOne({ _id: order.restaurant, owner: req.user._id });
        if (!restaurant) {
            return res.status(403).json({ success: false, message: 'Non hai i permessi su questo ordine' });
        }

        const { status } = req.body;
        const validTransitions = {
            ordinato: ['in_preparazione'],
            in_preparazione: order.deliveryType === 'ritiro' ? ['consegnato'] : ['in_consegna'],
            in_consegna: ['consegnato'],
            consegnato: []
        };

        if (!validTransitions[order.status].includes(status)) {
            return res.status(400).json({
                success: false,
                message: `Non puoi passare da '${order.status}' a '${status}'`
            });
        }

        order.status = status;
        await order.save();

        res.status(200).json({ success: true, order });
    } catch (error) {
        res.status(400).json({ success: false, message: error.message });
    }
};
// PUT /api/orders/:id/delivered  (client) - conferma ricezione ordine a domicilio
exports.confirmDelivery = async (req, res) => {
    try {
        const order = await Order.findOne({ _id: req.params.id, user: req.user._id });
        if (!order) {
            return res.status(404).json({ success: false, message: 'Ordine non trovato' });
        }

        if (order.status !== 'in_consegna') {
            return res.status(400).json({ success: false, message: 'Ordine non è in fase di consegna' });
        }

        order.status = 'consegnato';
        await order.save();

        res.status(200).json({ success: true, order });
    } catch (error) {
        res.status(400).json({ success: false, message: error.message });
    }
};

// GET /api/orders/restaurant/stats  (restaurant_owner) - statistiche del proprio ristorante
exports.getRestaurantStats = async (req, res) => {
    try {
        const { restaurantId } = req.query;
        if (!restaurantId) {
            return res.status(400).json({ success: false, message: 'Specifica il ristorante (restaurantId)' });
        }

        const restaurant = await Restaurant.findOne({ _id: restaurantId, owner: req.user._id });
        if (!restaurant) {
            return res.status(404).json({ success: false, message: 'Ristorante non trovato o non di tua proprietà' });
        }


        // Ordini per stato (quanti "ordinato", quanti "in_preparazione", ecc.)
        const byStatus = await Order.aggregate([
            { $match: { restaurant: restaurant._id } },
            { $group: { _id: '$status', count: { $sum: 1 } } }
        ]);
        const ordersByStatus = {};
        byStatus.forEach((s) => { ordersByStatus[s._id] = s.count; });

        // Fatturato e scontrino medio (solo ordini effettivamente consegnati)
        const revenueAgg = await Order.aggregate([
            { $match: { restaurant: restaurant._id, status: 'consegnato' } },
            {
                $group: {
                    _id: null,
                    totalRevenue: { $sum: '$totalPrice' },
                    totalOrders: { $sum: 1 },
                    averageOrderValue: { $avg: '$totalPrice' }
                }
            }
        ]);
        const revenue = revenueAgg[0] || { totalRevenue: 0, totalOrders: 0, averageOrderValue: 0 };

        // Ritiro vs domicilio (su tutti gli ordini, non solo consegnati, per vedere le preferenze dei clienti)
        const byDeliveryType = await Order.aggregate([
            { $match: { restaurant: restaurant._id } },
            { $group: { _id: '$deliveryType', count: { $sum: 1 } } }
        ]);
        const deliveryTypeBreakdown = {};
        byDeliveryType.forEach((d) => { deliveryTypeBreakdown[d._id] = d.count; });

        // Top 5 piatti più venduti per quantità (su ordini consegnati)
        const topItems = await Order.aggregate([
            { $match: { restaurant: restaurant._id, status: 'consegnato' } },
            { $unwind: '$items' },
            {
                $group: {
                    _id: '$items.name',
                    totalQuantity: { $sum: '$items.quantity' },
                    totalRevenue: { $sum: { $multiply: ['$items.price', '$items.quantity'] } }
                }
            },
            { $sort: { totalQuantity: -1 } },
            { $limit: 5 }
        ]);

        res.status(200).json({
            success: true,
            stats: {
                totalOrdersDelivered: revenue.totalOrders,
                totalRevenue: Math.round(revenue.totalRevenue * 100) / 100,
                averageOrderValue: Math.round((revenue.averageOrderValue || 0) * 100) / 100,
                ordersByStatus,
                deliveryTypeBreakdown,
                topSellingItems: topItems.map((i) => ({
                    name: i._id,
                    quantitySold: i.totalQuantity,
                    revenue: Math.round(i.totalRevenue * 100) / 100
                }))
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};


// GET /api/orders/pending-count  (restaurant_owner) - totale ordini da processare su tutti i propri ristoranti
exports.getPendingOrdersCount = async (req, res) => {
    try {
        const restaurants = await Restaurant.find({ owner: req.user._id }).select('_id');
        const restaurantIds = restaurants.map((r) => r._id);

        const count = await Order.countDocuments({
            restaurant: { $in: restaurantIds },
            status: 'ordinato'
        });

        res.status(200).json({ success: true, count });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};