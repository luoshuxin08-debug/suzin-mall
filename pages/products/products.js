const { partsStore } = require('../../utils/stores');
const { listUserProducts } = require('../../utils/user-products');
const { isAdmin, checkPassword, updatePassword, markAdmin, clearAdmin } = require('../../utils/admin');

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
        isAdmin: false,
        showAuthModal: false,
        authInput: '',
        authError: '',
        authSubmitting: false,
        showPwdModal: false,
        pwdOld: '',
        pwdNew: '',
        pwdNewConfirm: '',
        pwdError: '',
        pwdSubmitting: false,
    },

    async onLoad() {
        this.setData({ isAdmin: isAdmin() });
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
        // 云端读取已放开：所有人都能看到管理员记录的配件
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
            if (this.data.isAdmin && this.data.showOnlyMine && item.source !== 'user') return false;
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
        if (!this.data.isAdmin) return;
        this.setData({ showOnlyMine: !this.data.showOnlyMine }, () => this.applyFilter());
    },

    goDetail(event) {
        const { id, source } = event.currentTarget.dataset;
        wx.navigateTo({ url: '/pages/detail/detail?id=' + id + '&source=' + (source || 'builtin') });
    },

    goAddProduct() {
        if (!isAdmin()) {
            this.setData({ isAdmin: false });
            this.openAdminAuth();
            return;
        }
        wx.navigateTo({ url: '/pages/product-edit/product-edit' });
    },

    // ===== 管理员验证 =====
    openAdminAuth() {
        this.setData({ showAuthModal: true, authInput: '', authError: '' });
    },

    closeAuthModal() {
        this.setData({ showAuthModal: false, authInput: '', authError: '' });
    },

    // 弹窗内容区点击不冒泡关闭
    noop() {},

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
        wx.showToast({ title: '已解锁编辑功能', icon: 'success' });
    },

    exitAdmin() {
        clearAdmin();
        this.setData({ isAdmin: false, showOnlyMine: false }, () => this.applyFilter());
        wx.showToast({ title: '已退出管理', icon: 'none' });
    },

    // ===== 修改密码 =====
    openPwdModal() {
        this.setData({ showPwdModal: true, pwdOld: '', pwdNew: '', pwdNewConfirm: '', pwdError: '' });
    },

    closePwdModal() {
        this.setData({ showPwdModal: false, pwdOld: '', pwdNew: '', pwdNewConfirm: '', pwdError: '' });
    },

    onPwdOldInput(event) {
        this.setData({ pwdOld: event.detail.value, pwdError: '' });
    },

    onPwdNewInput(event) {
        this.setData({ pwdNew: event.detail.value, pwdError: '' });
    },

    onPwdNewConfirmInput(event) {
        this.setData({ pwdNewConfirm: event.detail.value, pwdError: '' });
    },

    async submitPwdChange() {
        if (this.data.pwdSubmitting) return;
        const oldPwd = this.data.pwdOld || '';
        const newPwd = (this.data.pwdNew || '').trim();
        const confirm = (this.data.pwdNewConfirm || '').trim();
        if (!oldPwd) {
            this.setData({ pwdError: '请输入旧密码' });
            return;
        }
        if (newPwd.length < 4) {
            this.setData({ pwdError: '新密码至少 4 位' });
            return;
        }
        if (newPwd !== confirm) {
            this.setData({ pwdError: '两次输入的新密码不一致' });
            return;
        }
        if (newPwd === oldPwd) {
            this.setData({ pwdError: '新密码不能和旧密码相同' });
            return;
        }

        this.setData({ pwdSubmitting: true, pwdError: '' });
        const result = await updatePassword(oldPwd, newPwd);
        this.setData({ pwdSubmitting: false });
        if (!result.ok) {
            this.setData({ pwdError: result.error || '修改失败，请重试' });
            return;
        }
        this.setData({ showPwdModal: false, pwdOld: '', pwdNew: '', pwdNewConfirm: '', pwdError: '' });
        wx.showToast({ title: '密码已更新', icon: 'success' });
    },
});
