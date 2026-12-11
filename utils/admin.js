// 管理员验证：前端本地状态 + 云端密码哈希校验。
// 密码不明文存云端，只存哈希；前端输入密码算哈希后比对。
// 注意：本质仍是"防君子"——懂反编译的人可绕过前端，个人记录场景够用。
const { cloud } = require('./cloud');

const STORAGE_KEY = 'suzin_admin_auth';
const VALID_DURATION = 7 * 24 * 60 * 60 * 1000; // 验证后 7 天内免重复输入

// 与云端默认记录一致的哈希算法（node 与小程序 JS 引擎语义一致）
function hashPassword(text) {
    const s = String(text || '');
    let h1 = 5381;
    let h2 = 52711;
    for (let i = 0; i < s.length; i += 1) {
        const c = s.charCodeAt(i);
        h1 = ((h1 << 5) + h1 + c) >>> 0;
        h2 = ((h2 << 7) - h2 + c) >>> 0;
    }
    return ('00000000' + h1.toString(16)).slice(-8) + ('00000000' + h2.toString(16)).slice(-8);
}

// 读取云端保存的密码哈希
async function fetchHash() {
    const result = await cloud.database
        .from('admin_config')
        .select('id,password_hash')
        .eq('id', 1)
        .limit(1);
    if (result.error) {
        return { hash: null, error: result.error };
    }
    const rows = result.data || [];
    return { hash: rows.length > 0 ? rows[0].password_hash : null, error: null };
}

// 校验密码（异步，读云端哈希比对）
async function checkPassword(input) {
    const { hash, error } = await fetchHash();
    if (error) {
        return { ok: false, error: error.message || '密码校验失败，请检查网络后重试' };
    }
    if (!hash) {
        return { ok: false, error: '未找到密码配置' };
    }
    return { ok: hashPassword(input) === hash, error: null };
}

// 修改密码：先验旧密码，通过后写入新哈希
async function updatePassword(oldPwd, newPwd) {
    const next = String(newPwd || '');
    if (next.length < 4) {
        return { ok: false, error: '新密码至少 4 位' };
    }
    const { hash, error } = await fetchHash();
    if (error) {
        return { ok: false, error: error.message || '校验失败，请检查网络' };
    }
    if (!hash) {
        return { ok: false, error: '未找到密码配置' };
    }
    if (hashPassword(oldPwd) !== hash) {
        return { ok: false, error: '旧密码不正确' };
    }

    const updateResult = await cloud.database
        .from('admin_config')
        .update({ password_hash: hashPassword(next) })
        .eq('id', 1)
        .select('id');
    if (updateResult.error) {
        return { ok: false, error: updateResult.error.message || '保存失败，请重试' };
    }
    return { ok: true, error: null };
}

// 当前是否处于已验证的管理员状态（本地记忆，带过期）
function isAdmin() {
    try {
        const raw = wx.getStorageSync(STORAGE_KEY);
        if (!raw || !raw.expireAt) return false;
        if (Date.now() > Number(raw.expireAt)) {
            wx.removeStorageSync(STORAGE_KEY);
            return false;
        }
        return true;
    } catch (error) {
        return false;
    }
}

// 密码验证通过后调用，记住管理员状态
function markAdmin() {
    try {
        wx.setStorageSync(STORAGE_KEY, { expireAt: Date.now() + VALID_DURATION });
    } catch (error) {
        // 存储失败不影响本次使用，只是下次要重新输
    }
}

// 退出管理员状态
function clearAdmin() {
    try {
        wx.removeStorageSync(STORAGE_KEY);
    } catch (error) {
        // ignore
    }
}

module.exports = {
    hashPassword,
    checkPassword,
    updatePassword,
    isAdmin,
    markAdmin,
    clearAdmin,
};
