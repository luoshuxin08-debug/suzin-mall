const { partsStore } = require('../../utils/stores');
const { listUserProducts, createUserProduct } = require('../../utils/user-products');
const { isSignedIn, signInWithWechat } = require('../../utils/auth');
const { pickCompressedImage } = require('../../utils/image-store');
const { isAdmin } = require('../../utils/admin');

Page({
    data: {
        image: '',
        name: '',
        category: '',
        categories: [],
        customCategory: '',
        description: '',
        saving: false,
        error: '',
    },

    onLoad() {
        // 守卫：非管理员不能进入新增页
        if (!isAdmin()) {
            wx.showToast({ title: '请先验证管理员身份', icon: 'none' });
            setTimeout(() => wx.navigateBack(), 700);
            return;
        }
        this.loadCategories();
    },

    // 分类来源：内置配件 + 用户自己已建记录里出现过的分类，去重。
    async loadCategories() {
        const [partsResult, userResult] = await Promise.all([
            partsStore.list(),
            listUserProducts(),
        ]);
        const set = [];
        (partsResult.data || []).forEach((item) => {
            if (item.category && set.indexOf(item.category) === -1) set.push(item.category);
        });
        // 未登录时 listUserProducts 可能报错，忽略即可，只展示内置分类。
        (userResult.data || []).forEach((item) => {
            if (item.category && set.indexOf(item.category) === -1) set.push(item.category);
        });
        this.setData({ categories: set });
    },

    async onPickImage() {
        wx.showLoading({ title: '处理图片…', mask: true });
        try {
            const dataUrl = await pickCompressedImage();
            wx.hideLoading();
            if (dataUrl) {
                this.setData({ image: dataUrl, error: '' });
            }
        } catch (error) {
            wx.hideLoading();
            this.setData({ error: '图片处理失败，换一张试试' });
        }
    },

    onNameInput(event) {
        this.setData({ name: event.detail.value });
    },

    onDescriptionInput(event) {
        this.setData({ description: event.detail.value });
    },

    onCustomCategoryInput(event) {
        this.setData({ customCategory: event.detail.value });
    },

    onCategoryTap(event) {
        this.setData({ category: event.currentTarget.dataset.category, customCategory: '', error: '' });
    },

    onAddCustomCategory() {
        const value = (this.data.customCategory || '').trim();
        if (!value) return;
        const categories = this.data.categories.slice();
        if (categories.indexOf(value) === -1) categories.push(value);
        this.setData({ categories, category: value, customCategory: '', error: '' });
    },

    async ensureLogin() {
        if (await isSignedIn()) return true;
        const result = await signInWithWechat();
        if (result.error || !result.session) {
            this.setData({ error: (result.error && result.error.message) || '登录失败，请重试' });
            return false;
        }
        return true;
    },

    async onSave() {
        if (this.data.saving) return;
        if (!isAdmin()) {
            wx.showToast({ title: '管理员状态已失效，请重新验证', icon: 'none' });
            return;
        }
        const name = (this.data.name || '').trim();
        if (!name) {
            this.setData({ error: '先写下配件名字吧' });
            return;
        }
        if (!this.data.category) {
            this.setData({ error: '选一个分类，或新增一个' });
            return;
        }

        this.setData({ saving: true, error: '' });
        const loggedIn = await this.ensureLogin();
        if (!loggedIn) {
            this.setData({ saving: false });
            return;
        }

        const result = await createUserProduct({
            name,
            category: this.data.category,
            description: this.data.description || '',
            imagePath: this.data.image || '',
        });
        this.setData({ saving: false });
        if (result.error) {
            this.setData({ error: result.error.message || '保存失败，请重试' });
            return;
        }
        wx.showToast({ title: '已记下', icon: 'success' });
        setTimeout(() => wx.navigateBack(), 600);
    },
});
