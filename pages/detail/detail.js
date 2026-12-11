const { partsStore } = require('../../utils/stores');
const { listUserProducts, removeUserProduct } = require('../../utils/user-products');
const { isAdmin } = require('../../utils/admin');

Page({
    data: {
        product: null,
        loading: true,
        error: '',
        isAdmin: false,
    },

    partId: null,
    source: 'builtin',

    async onLoad(options) {
        this.partId = Number(options.id);
        this.source = options.source || 'builtin';
        this.setData({ isAdmin: isAdmin() });
        await this.loadProduct();
    },

    async loadProduct() {
        this.setData({ loading: true, error: '' });
        if (this.source === 'user') {
            const result = await listUserProducts();
            if (result.error) {
                this.setData({ loading: false, product: null, error: result.error.message || '加载失败' });
                return;
            }
            const found = (result.data || []).find((item) => item.id === this.partId);
            if (!found) {
                this.setData({ loading: false, product: null, error: '这条记录不存在或已删除' });
                return;
            }
            this.setData({ product: found, loading: false, error: '' });
            return;
        }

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

    onRemove() {
        if (!this.data.isAdmin || !this.data.product) return;
        wx.showModal({
            title: '删除这条记录',
            content: '删除后无法恢复，确定要删掉吗？',
            confirmColor: '#e5484d',
            success: async (res) => {
                if (!res.confirm) return;
                const result = await removeUserProduct(this.partId);
                if (result.error) {
                    wx.showToast({ title: '删除失败，请重试', icon: 'none' });
                    return;
                }
                wx.showToast({ title: '已删除', icon: 'success' });
                setTimeout(() => wx.navigateBack(), 600);
            },
        });
    },
});
