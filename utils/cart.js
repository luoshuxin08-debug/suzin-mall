const { cloud, partsStore, cartStore } = require('./stores');

async function getSession() {
    const result = await cloud.auth.getSession();
    if (result.error || !result.data) return null;
    return result.data;
}

async function addPartToCart(partId, requestedQuantity) {
    const quantity = Math.max(1, Number(requestedQuantity) || 1);
    const session = await getSession();
    if (!session) return { needLogin: true };

    const partsResult = await partsStore.list();
    if (partsResult.error) return { error: partsResult.error };
    const part = (partsResult.data || []).find((item) => item.id === partId);
    if (!part) return { error: { message: '配件不存在或已下架' } };

    const cartResult = await cartStore.list();
    if (cartResult.error) return { error: cartResult.error };
    const existing = (cartResult.data || []).find((item) => item.partId === partId);
    const now = new Date().toISOString();

    if (existing) {
        const result = await cartStore.update(existing.id, {
            quantity: existing.quantity + quantity,
            selected: true,
            updated_at: now,
        });
        return { error: result.error };
    }

    const result = await cartStore.create({
        part_id: part.id,
        name: part.name,
        price: part.price,
        image_path: part.imagePath,
        quantity: quantity,
        selected: true,
        updated_at: now,
    });
    return { error: result.error };
}

async function loadCartCount() {
    const session = await getSession();
    if (!session) return 0;
    const result = await cartStore.list();
    if (result.error || !Array.isArray(result.data)) return 0;
    return result.data.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
}

module.exports = { getSession, addPartToCart, loadCartCount };
