// 微信登录：写云端用户数据前必须有 WorkBuddy session。
// 登录由用户点击触发，wx.login 拿 code，SDK 用 code + 当前 appid 换取 session。
const { cloud } = require('./cloud');

async function getSession() {
    const { data, error } = await cloud.auth.getSession();
    if (error) return { session: null, error };
    return { session: data || null, error: null };
}

// 返回 true 表示已登录；未登录时不在这里偷偷登录，交由页面在用户点击后调用 signIn。
async function isSignedIn() {
    const { session } = await getSession();
    return !!session;
}

function signInWithWechat() {
    return new Promise((resolve) => {
        wx.login({
            success: async (loginRes) => {
                if (!loginRes.code) {
                    resolve({ session: null, error: { message: '登录失败，请重试' } });
                    return;
                }
                try {
                    let appid = '';
                    try {
                        appid = wx.getAccountInfoSync().miniProgram.appId || '';
                    } catch (e) {
                        appid = '';
                    }
                    const result = await cloud.auth.signInWithWechat(loginRes.code, appid);
                    if (result.error) {
                        resolve({ session: null, error: result.error });
                        return;
                    }
                    resolve({ session: result.data, error: null });
                } catch (error) {
                    resolve({ session: null, error: { message: (error && error.message) || '登录失败，请重试' } });
                }
            },
            fail: (err) => {
                resolve({ session: null, error: { message: (err && err.errMsg) || '登录失败，请重试' } });
            },
        });
    });
}

module.exports = {
    getSession,
    isSignedIn,
    signInWithWechat,
};
