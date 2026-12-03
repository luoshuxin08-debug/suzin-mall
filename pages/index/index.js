const { partsStore } = require('../../utils/stores');

Page({
    data: {
        hotProducts: [],
        loading: true,
        error: '',
    },

    async onShow() {
        await this.loadProducts();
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

    goDetail(event) {
        wx.navigateTo({ url: '/pages/detail/detail?id=' + event.currentTarget.dataset.id });
    },

    makeCall() {
        wx.makePhoneCall({ phoneNumber: '13729711002' });
    },
});
