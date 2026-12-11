const { partsStore } = require('../../utils/stores');
const { listUserProducts } = require('../../utils/user-products');
const { readFeatured } = require('../../utils/featured');
const { isAdmin, checkPassword, markAdmin } = require('../../utils/admin');

Page({
    data: {
        hotProducts: [],
        loading: true,
        error: '',
        isAdmin: false,
        showAuthModal: false,
        authInput: '',
        authError: '',
        authSubmitting: false,
    },

    async onLoad() {
        this.setData({ isAdmin: isAdmin() });
    },

    async onShow() {
        // 退出管理员、从编辑页返回时都要刷新状态与列表
        this.setData({ isAdmin: isAdmin() });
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
            this.setData({ loading: false, hotProducts: [], error: partsResult.error.message || '配件加载失败' });
            return;
        }

        const builtin = (partsResult.data || []).map((item) => Object.assign({}, item, {
            source: 'builtin',
            key: 'b-' + item.id,
        }));
        const mine = (userResult.data || []).map((item) => Object.assign({}, item, {
            key: 'u-' + item.id,
        }));
        const byKey = {};
        builtin.concat(mine).forEach((item) => { byKey[item.key] = item; });

        let hot = [];
        if (featuredResult.configured && !featuredResult.error) {
            // 管理员已配置：严格按勾选顺序展示（空数组即展示空）
            (featuredResult.keys || []).forEach((key) => {
                if (byKey[key]) hot.push(byKey[key]);
            });
        } else {
            // 未配置过：降级展示内置经典，保证上线后首页不空白
            hot = builtin.filter((item) => item.hot).slice(0, 6);
        }
        this.setData({ hotProducts: hot, loading: false, error: '' });
    },

    goDetail(event) {
        const { id, source } = event.currentTarget.dataset;
        wx.navigateTo({ url: '/pages/detail/detail?id=' + id + '&source=' + (source || 'builtin') });
    },

    // ===== 管理经典配件 =====
    manageFeatured() {
        if (this.data.isAdmin) {
            wx.navigateTo({ url: '/pages/featured-edit/featured-edit' });
            return;
        }
        this.setData({ showAuthModal: true, authInput: '', authError: '' });
    },

    noop() {},

    closeAuthModal() {
        this.setData({ showAuthModal: false, authInput: '', authError: '' });
    },

    onAuthInput(event) {
        this.setData({ authInput: event.detail.value, authError: '' });
    },

    async submitAuth() {
        if (this.data.authSubmitting) return;
        const input = (this.data.authInput || '').trim();
        if (!input) {
            this.setData({ authError: '请输入管理密码' });
            return;
        }
        this.setData({ authSubmitting: true, authError: '' });
        const result = await checkPassword(input);
        this.setData({ authSubmitting: false });
        if (result.error) {
            this.setData({ authError: result.error });
            return;
        }
        if (!result.ok) {
            this.setData({ authError: '密码不正确，请重试' });
            return;
        }
        markAdmin();
        this.setData({ isAdmin: true, showAuthModal: false, authInput: '', authError: '' });
        wx.navigateTo({ url: '/pages/featured-edit/featured-edit' });
    },

    makeCall() {
        wx.makePhoneCall({ phoneNumber: '13729711002' });
    },
});
