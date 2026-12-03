const { cloud } = require('../../utils/cloud');
const { addPartToCart } = require('../../utils/cart');

Page({
    data: {
        email: '',
        code: '',
        sending: false,
        submitting: false,
        codeSent: false,
        error: '',
        notice: '',
    },

    pendingOtp: null,

    onEmailInput(event) {
        this.setData({ email: event.detail.value, error: '', notice: '' });
    },

    onCodeInput(event) {
        this.setData({ code: event.detail.value, error: '' });
    },

    async sendCode() {
        const email = (this.data.email || '').trim();
        if (!email || email.indexOf('@') === -1) {
            this.setData({ error: '请输入有效的邮箱地址' });
            return;
        }
        this.setData({ sending: true, error: '', notice: '' });
        const result = await cloud.auth.sendOtp({ email });
        if (result.error) {
            this.setData({ sending: false, error: result.error.message || '验证码发送失败，请重试' });
            return;
        }
        this.pendingOtp = {
            email,
            verificationId: result.data.verificationId,
            isExistingUser: result.data.isExistingUser,
        };
        this.setData({ sending: false, codeSent: true, notice: '验证码已发送，请查收邮件' });
    },

    async submitLogin() {
        const pending = this.pendingOtp;
        const email = (this.data.email || '').trim();
        const code = (this.data.code || '').trim();
        if (!pending || pending.email !== email) {
            this.setData({ error: '请先获取当前邮箱的验证码' });
            return;
        }
        if (!code) {
            this.setData({ error: '请输入邮箱收到的验证码' });
            return;
        }
        this.setData({ submitting: true, error: '' });
        const result = await cloud.auth.verifyOtp({
            email: pending.email,
            verificationId: pending.verificationId,
            isExistingUser: pending.isExistingUser,
            token: code,
        });
        if (result.error) {
            this.setData({ submitting: false, error: result.error.message || '登录失败，请检查验证码' });
            return;
        }

        this.pendingOtp = null;
        getApp().resetSession();

        const app = getApp();
        if (app.globalData.pendingPartId) {
            const pendingPartId = app.globalData.pendingPartId;
            app.globalData.pendingPartId = null;
            const addResult = await addPartToCart(pendingPartId);
            if (addResult.error) {
                wx.showToast({ title: '登录成功，但加入购物车失败', icon: 'none' });
            } else {
                wx.showToast({ title: '登录成功，已加入购物车', icon: 'success' });
            }
        } else {
            wx.showToast({ title: '登录成功', icon: 'success' });
        }

        this.setData({ submitting: false });
        setTimeout(() => {
            const pages = getCurrentPages();
            if (pages.length > 1) wx.navigateBack();
            else wx.reLaunch({ url: '/pages/index/index' });
        }, 500);
    },
});
