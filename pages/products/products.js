const { partsStore } = require('../../utils/stores');
const { addPartToCart, loadCartCount } = require('../../utils/cart');

Page({
    data: {
        allProducts: [],
        visibleProducts: [],
        categories: ['全部'],
        activeCategory: '全部',
        keyword: '',
        sort: 'default',
        loading: true,
        error: '',
        cartCount: 0,
    },

    async onLoad() {
        await this.loadProducts();
    },

    async onShow() {
        await this.refreshCart();
    },

    async loadProducts() {
        this.setData({ loading: true, error: '' });
        const result = await partsStore.list();
        if (result.error) {
            this.setData({ loading: false, allProducts: [], visibleProducts: [], error: result.error.message || '配件加载失败' });
            return;
        }
        const products = result.data || [];
        const categories = ['全部'];
        products.forEach((item) => {
            if (item.category && categories.indexOf(item.category) === -1) categories.push(item.category);
        });
        this.setData({ allProducts: products, categories, loading: false }, () => this.applyFilter());
    },

    applyFilter() {
        const keyword = (this.data.keyword || '').trim().toLowerCase();
        let list = this.data.allProducts.filter((item) => {
            const matchCategory = this.data.activeCategory === '全部' || item.category === this.data.activeCategory;
            const searchable = (item.name + item.description + item.category + item.specs).toLowerCase();
            const matchKeyword = !keyword || searchable.indexOf(keyword) !== -1;
            return matchCategory && matchKeyword;
        });
        if (this.data.sort === 'priceAsc') {
            list = list.slice().sort((a, b) => a.price - b.price);
        } else if (this.data.sort === 'priceDesc') {
            list = list.slice().sort((a, b) => b.price - a.price);
        }
        this.setData({ visibleProducts: list });
    },

    onSearchInput(event) {
        this.setData({ keyword: event.detail.value }, () => this.applyFilter());
    },

    onCategoryTap(event) {
        this.setData({ activeCategory: event.currentTarget.dataset.category }, () => this.applyFilter());
    },

    onSortTap(event) {
        this.setData({ sort: event.currentTarget.dataset.sort }, () => this.applyFilter());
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
});
