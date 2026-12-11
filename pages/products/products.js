const { partsStore } = require('../../utils/stores');
const { listUserProducts } = require('../../utils/user-products');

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
        showOnlyMine: false,
        myCount: 0,
    },

    async onLoad() {
        await this.loadProducts();
    },

    async onShow() {
        // 从新增页返回后刷新，保证新记的配件立即出现
        if (this.data.allProducts.length > 0 || this.data.error) {
            await this.loadProducts();
        }
    },

    async loadProducts() {
        this.setData({ loading: true, error: '' });
        const [partsResult, userResult] = await Promise.all([
            partsStore.list(),
            listUserProducts(),
        ]);
        if (partsResult.error) {
            this.setData({ loading: false, allProducts: [], visibleProducts: [], error: partsResult.error.message || '配件加载失败' });
            return;
        }

        const builtin = (partsResult.data || []).map((item) => Object.assign({}, item, {
            source: 'builtin',
            key: 'b-' + item.id,
        }));
        // 用户记录可能因为未登录而失败，静默降级为不显示自己的记录
        const mine = (userResult.data || []).map((item) => Object.assign({}, item, {
            key: 'u-' + item.id,
        }));

        const all = builtin.concat(mine);
        const categorySet = ['全部'];
        all.forEach((item) => {
            if (item.category && categorySet.indexOf(item.category) === -1) categorySet.push(item.category);
        });

        this.setData({
            allProducts: all,
            categories: categorySet,
            myCount: mine.length,
            loading: false,
            error: '',
        }, () => this.applyFilter());
    },

    applyFilter() {
        const keyword = (this.data.keyword || '').trim().toLowerCase();
        let list = this.data.allProducts.filter((item) => {
            if (this.data.showOnlyMine && item.source !== 'user') return false;
            const matchCategory = this.data.activeCategory === '全部' || item.category === this.data.activeCategory;
            const searchable = ((item.name || '') + (item.description || '') + (item.category || '') + (item.specs || '')).toLowerCase();
            const matchKeyword = !keyword || searchable.indexOf(keyword) !== -1;
            return matchCategory && matchKeyword;
        });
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

    onToggleMine() {
        this.setData({ showOnlyMine: !this.data.showOnlyMine }, () => this.applyFilter());
    },

    goDetail(event) {
        const { id, source } = event.currentTarget.dataset;
        wx.navigateTo({ url: '/pages/detail/detail?id=' + id + '&source=' + (source || 'builtin') });
    },

    goAddProduct() {
        wx.navigateTo({ url: '/pages/product-edit/product-edit' });
    },
});
