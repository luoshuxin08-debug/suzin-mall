const { partsStore } = require('../../utils/stores');

Page({
    data: {
        product: null,
        loading: true,
        error: '',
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
});
