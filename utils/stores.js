const { cloud } = require('./cloud');
const { createTableAccess } = require('./workbuddy-data-access');

const PARTS_COLUMNS = ['id', 'name', 'category', 'price', 'description', 'image_path', 'specs', 'stock', 'hot', 'sort_order'];
const CART_COLUMNS = ['id', 'part_id', 'name', 'price', 'image_path', 'quantity', 'selected', 'created_at'];
const ORDER_COLUMNS = ['id', 'order_no', 'items', 'total', 'buyer_email', 'status', 'created_at'];

function formatMoney(value) {
    const number = Number(value);
    return '¥' + (Number.isFinite(number) ? number.toFixed(2) : '0.00');
}

function mapPart(row) {
    return {
        id: row.id,
        name: row.name,
        category: row.category,
        price: Number(row.price) || 0,
        priceText: formatMoney(row.price),
        description: row.description || '',
        imagePath: row.image_path || '',
        specs: row.specs || '',
        stock: Number(row.stock) || 0,
        hot: !!row.hot,
        sortOrder: Number(row.sort_order) || 0,
    };
}

function mapCart(row) {
    const price = Number(row.price) || 0;
    const quantity = Number(row.quantity) || 1;
    return {
        id: row.id,
        partId: row.part_id,
        name: row.name,
        price: price,
        priceText: formatMoney(price),
        imagePath: row.image_path || '',
        quantity: quantity,
        selected: !!row.selected,
        subtotalText: formatMoney(price * quantity),
        createdAt: row.created_at || '',
    };
}

function mapOrder(row) {
    let items = row.items;
    if (typeof items === 'string') {
        try {
            items = JSON.parse(items);
        } catch (error) {
            items = [];
        }
    }
    if (!Array.isArray(items)) items = [];
    const total = Number(row.total) || 0;
    return {
        id: row.id,
        orderNo: row.order_no,
        items: items,
        itemCount: items.reduce((sum, item) => sum + (Number(item.quantity) || 1), 0),
        total: total,
        totalText: formatMoney(total),
        buyerEmail: row.buyer_email || '',
        status: row.status || 'submitted',
        createdAt: row.created_at || '',
        createdText: row.created_at ? String(row.created_at).replace('T', ' ').slice(0, 16) : '',
    };
}

const partsStore = createTableAccess(cloud, {
    table: 'parts',
    columns: PARTS_COLUMNS,
    fromRow: mapPart,
    orderBy: { column: 'sort_order', ascending: true },
});

const cartStore = createTableAccess(cloud, {
    table: 'cart_items',
    columns: CART_COLUMNS,
    fromRow: mapCart,
    orderBy: { column: 'created_at', ascending: false },
});

const ordersStore = createTableAccess(cloud, {
    table: 'orders',
    columns: ORDER_COLUMNS,
    fromRow: mapOrder,
    orderBy: { column: 'created_at', ascending: false },
});

module.exports = {
    cloud,
    partsStore,
    cartStore,
    ordersStore,
    formatMoney,
    mapPart,
    mapCart,
    mapOrder,
};
