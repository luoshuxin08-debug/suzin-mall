const { partsStore } = require('../../utils/stores');
const { listUserProducts } = require('../../utils/user-products');
const { readFeatured, saveFeatured } = require('../../utils/featured');
const { isAdmin } = require('../../utils/admin');

Page({
    data: {
        products: [],
        loading: true,
        error: '',
        saving: false,
        selectedCount: 0,
        hasMine: false,
    },

    async onLoad() {
        if (!isAdmin()) {
            wx.showToast({ title: '请先验证管理员身份', icon: 'none' });
            setTimeout(() => wx.navigateBack(), 700);
            return;
        }
        await this.loadProducts();
    },

    async loadProducts() {
        this.setData({ loading: true, error: '' });
        const [partsResult, userResult, featuredResult] = await Promise.all([
            partsStore.list(),
            listUserProducts(),
            readFeatured(),
        ]);
        if (partsResult.error) {
            this.setData({ loading: false, error: partsResult.error.message || '配件加载失败' });
            return;
        }

        const builtin = (partsResult.data || []).map((item) => ({
            key: 'b-' + item.id,
            id: item.id,
            source: 'builtin',
            name: item.name,
            category: item.category,
            imagePath: item.imagePath,
        }));
        const mine = (userResult.data || []).map((item) => ({
            key: 'u-' + item.id,
            id: item.id,
            source: 'user',
            name: item.name,
            category: item.category,
            imagePath: item.imagePath,
        }));

        const selected = {};
        (featuredResult.keys || []).forEach((key) => { selected[key] = true; });
        const products = builtin.concat(mine).map((item) => Object.assign({}, item, {
            checked: !!selected[item.key],
        }));

        this.setData({
            products,
            selectedCount: products.filter((item) => item.checked).length,
            hasMine: mine.length > 0,
            loading: false,
            error: '',
        });
    },

    onToggle(event) {
        const key = event.currentTarget.dataset.key;
        const products = this.data.products.map((item) => (
            item.key === key ? Object.assign({}, item, { checked: !item.checked }) : item
        ));
        this.setData({
            products,
            selectedCount: products.filter((item) => item.checked).length,
        });
    },

    async onSave() {
        if (this.data.saving) return;
        if (!isAdmin()) {
            wx.showToast({ title: '管理员状态已失效，请重新验证', icon: 'none' });
            return;
        }
        const keys = this.data.products.filter((item) => item.checked).map((item) => item.key);
        this.setData({ saving: true });
        const result = await saveFeatured(keys);
        this.setData({ saving: false });
        if (result.error) {
            wx.showToast({ title: result.error.message || '保存失败，请重试', icon: 'none' });
            return;
        }
        wx.showToast({ title: '已更新经典配件', icon: 'success' });
        setTimeout(() => wx.navigateBack(), 600);
    },
});
