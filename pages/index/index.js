const { partsStore } = require('../../utils/stores');
const { addPartToCart, loadCartCount } = require('../../utils/cart');

Page({
    data: {
        hotProducts: [],
        loading: true,
        error: '',
        cartCount: 0,
    },

    async onShow() {
        await this.loadProducts();
        await this.refreshCart();
    },

    async loadProducts() {
        this.setData({ loading: true, error: '' });
        const result = await partsStore.list();
        if (result.error) {
            this.setData({ loading: false, hotProducts: [], error: result.error.message || '配件加载失败' });
            return;
        }
        const hot = (result.data || []).filter((item) => item.hot).slice(0, 6);
        this.setData({ hotProducts: hot, loading: false, error: '' });
    },

    async refreshCart() {
        const count = await loadCartCount();
        this.setData({ cartCount: count });
    },

    goDetail(event) {
        wx.navigateTo({ url: '/pages/detail/detail?id=' + event.currentTarget.dataset.id });
    },

    async addToCart(event) {
        const partId = Number(event.currentTarget.dataset.id);
        const result = await addPartToCart(partId);
        if (result.needLogin) {
            getApp().globalData.pendingPartId = partId;
            wx.navigateTo({ url: '/pages/login/login' });
            return;
        }
        if (result.error) {
            wx.showToast({ title: result.error.message || '加入购物车失败', icon: 'none' });
            return;
        }
        wx.showToast({ title: '已加入购物车', icon: 'success' });
        await this.refreshCart();
    },

    goCart() {
        wx.navigateTo({ url: '/pages/cart/cart' });
    },

    makeCall() {
        wx.makePhoneCall({ phoneNumber: '13729711002' });
    },
});
