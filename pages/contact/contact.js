Page({
    makeCall() {
        wx.makePhoneCall({ phoneNumber: '13729711002' });
    },

    goProducts() {
        wx.reLaunch({ url: '/pages/products/products' });
    },
});
