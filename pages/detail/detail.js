const { partsStore } = require('../../utils/stores');
const { addPartToCart } = require('../../utils/cart');

Page({
    data: {
        product: null,
        loading: true,
        error: '',
        quantity: 1,
    },

    partId: null,

    async onLoad(options) {
        this.partId = Number(options.id);
        await this.loadProduct();
    },

    async loadProduct() {
        this.setData({ loading: true, error: '' });
        const result = await partsStore.list();
        if (result.error) {
            this.setData({ loading: false, product: null, error: result.error.message || '配件加载失败' });
            return;
        }
        const found = (result.data || []).find((item) => item.id === this.partId);
        if (!found) {
            this.setData({ loading: false, product: null, error: '配件不存在或已下架' });
            return;
        }
        found.specList = found.specs ? found.specs.split('｜').filter(Boolean) : [];
        this.setData({ product: found, loading: false, error: '' });
    },

    changeQuantity(event) {
        const delta = Number(event.currentTarget.dataset.delta);
        const max = this.data.product ? this.data.product.stock || 99 : 99;
        let quantity = this.data.quantity + delta;
        if (quantity < 1) quantity = 1;
        if (quantity > max) quantity = max;
        this.setData({ quantity });
    },

    async handleAdd(buyNow) {
        if (!this.data.product) return;
        const result = await addPartToCart(this.partId, this.data.quantity);
        if (result.needLogin) {
            getApp().globalData.pendingPartId = this.partId;
            wx.navigateTo({ url: '/pages/login/login' });
            return;
        }
        if (result.error) {
            wx.showToast({ title: result.error.message || '加入购物车失败', icon: 'none' });
            return;
        }
        wx.showToast({ title: '已加入购物车', icon: 'success' });
        if (buyNow) {
            setTimeout(() => wx.navigateTo({ url: '/pages/cart/cart' }), 400);
        }
    },

    addToCart() {
        this.handleAdd(false);
    },

    buyNow() {
        this.handleAdd(true);
    },
});
