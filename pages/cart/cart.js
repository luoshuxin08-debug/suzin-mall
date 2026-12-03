const { cartStore, ordersStore, formatMoney } = require('../../utils/stores');
const { getSession } = require('../../utils/cart');

Page({
    data: {
        authState: 'checking',
        items: [],
        totalText: '¥0.00',
        selectedCount: 0,
        loading: true,
        error: '',
    },

    async onShow() {
        await this.loadCart();
    },

    async loadCart() {
        this.setData({ authState: 'checking', loading: true, error: '' });
        const session = await getSession();
        if (!session) {
            this.setData({ authState: 'signed-out', loading: false, items: [], totalText: '¥0.00', selectedCount: 0 });
            return;
        }
        const result = await cartStore.list();
        if (result.error) {
            this.setData({ authState: 'signed-in', loading: false, items: [], error: result.error.message || '购物车加载失败' });
            return;
        }
        const items = result.data || [];
        const selected = items.filter((item) => item.selected);
        const total = selected.reduce((sum, item) => sum + item.price * item.quantity, 0);
        this.setData({
            authState: 'signed-in',
            loading: false,
            items,
            totalText: formatMoney(total),
            selectedCount: selected.length,
            error: '',
        });
    },

    goLogin() {
        wx.navigateTo({ url: '/pages/login/login' });
    },

    goProducts() {
        wx.reLaunch({ url: '/pages/products/products' });
    },

    async updateQuantity(event) {
        const id = Number(event.currentTarget.dataset.id);
        const delta = Number(event.currentTarget.dataset.delta);
        const item = this.data.items.find((row) => row.id === id);
        if (!item) return;
        const quantity = item.quantity + delta;
        if (quantity < 1) return;
        const result = await cartStore.update(id, {
            quantity,
            updated_at: new Date().toISOString(),
        });
        if (result.error) {
            wx.showToast({ title: result.error.message || '更新失败', icon: 'none' });
            return;
        }
        await this.loadCart();
    },

    async toggleSelect(event) {
        const id = Number(event.currentTarget.dataset.id);
        const item = this.data.items.find((row) => row.id === id);
        if (!item) return;
        const result = await cartStore.update(id, {
            selected: !item.selected,
            updated_at: new Date().toISOString(),
        });
        if (result.error) {
            wx.showToast({ title: result.error.message || '更新失败', icon: 'none' });
            return;
        }
        await this.loadCart();
    },

    async removeItem(event) {
        const id = Number(event.currentTarget.dataset.id);
        const confirmed = await new Promise((resolve) => {
            wx.showModal({
                title: '移除配件',
                content: '确定要从购物车移除这件配件吗？',
                success: (result) => resolve(!!result.confirm),
                fail: () => resolve(false),
            });
        });
        if (!confirmed) return;
        const result = await cartStore.remove(id);
        if (result.error) {
            wx.showToast({ title: result.error.message || '移除失败', icon: 'none' });
            return;
        }
        wx.showToast({ title: '已移除', icon: 'success' });
        await this.loadCart();
    },

    async submitOrder() {
        const selected = this.data.items.filter((item) => item.selected);
        if (selected.length === 0) {
            wx.showToast({ title: '请先选择配件', icon: 'none' });
            return;
        }
        const session = await getSession();
        if (!session) {
            this.setData({ authState: 'signed-out' });
            return;
        }
        const total = selected.reduce((sum, item) => sum + item.price * item.quantity, 0);
        const orderNo = 'JSJ' + Date.now() + Math.floor(Math.random() * 900 + 100);
        const orderResult = await ordersStore.create({
            order_no: orderNo,
            items: selected.map((item) => ({
                part_id: item.partId,
                name: item.name,
                price: item.price,
                quantity: item.quantity,
                image_path: item.imagePath,
            })),
            total,
            buyer_email: session.user && session.user.email ? session.user.email : '',
            status: 'submitted',
        });
        if (orderResult.error) {
            wx.showToast({ title: orderResult.error.message || '提交失败', icon: 'none' });
            return;
        }
        for (const item of selected) {
            await cartStore.remove(item.id);
        }
        wx.showToast({ title: '采购清单已提交', icon: 'success' });
        await this.loadCart();
        setTimeout(() => wx.navigateTo({ url: '/pages/orders/orders' }), 500);
    },

    goOrders() {
        wx.navigateTo({ url: '/pages/orders/orders' });
    },
});
