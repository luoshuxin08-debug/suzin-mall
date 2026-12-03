const { ordersStore } = require('../../utils/stores');
const { getSession } = require('../../utils/cart');

Page({
    data: {
        authState: 'checking',
        orders: [],
        loading: true,
        error: '',
    },

    async onShow() {
        await this.loadOrders();
    },

    async loadOrders() {
        this.setData({ authState: 'checking', loading: true, error: '' });
        const session = await getSession();
        if (!session) {
            this.setData({ authState: 'signed-out', loading: false, orders: [] });
            return;
        }
        const result = await ordersStore.list();
        if (result.error) {
            this.setData({ authState: 'signed-in', loading: false, orders: [], error: result.error.message || '清单加载失败' });
            return;
        }
        this.setData({ authState: 'signed-in', loading: false, orders: result.data || [], error: '' });
    },

    goLogin() {
        wx.navigateTo({ url: '/pages/login/login' });
    },

    goProducts() {
        wx.reLaunch({ url: '/pages/products/products' });
    },
});
