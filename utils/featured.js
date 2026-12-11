// 首页「经典配件」配置：存管理员勾选的产品标识（b-<id> 内置 / u-<id> 用户记录）。
// 配置单行存储，RLS 放开读/写，靠前端管理员守卫控制谁能改（防君子，非安全边界）。
const { cloud } = require('./cloud');

const CONFIG_COLUMNS = ['id', 'product_keys', 'configured', 'updated_at'];

function parseKeys(text) {
    if (!text) return [];
    try {
        const parsed = JSON.parse(text);
        return Array.isArray(parsed) ? parsed.filter((k) => typeof k === 'string') : [];
    } catch (error) {
        return [];
    }
}

// configured=false 表示管理员从未配置过，首页应降级展示内置 hot 配件。
async function readFeatured() {
    const result = await cloud.database
        .from('featured_config')
        .select(CONFIG_COLUMNS.join(','))
        .eq('id', 1);
    if (result.error) {
        return { keys: [], configured: false, error: result.error };
    }
    const rows = result.data || [];
    if (rows.length === 0) {
        return { keys: [], configured: false, error: null };
    }
    return {
        keys: parseKeys(rows[0].product_keys),
        configured: !!rows[0].configured,
        error: null,
    };
}

async function saveFeatured(keys) {
    const list = Array.isArray(keys) ? keys.filter((k) => typeof k === 'string') : [];
    const result = await cloud.database
        .from('featured_config')
        .update({ product_keys: JSON.stringify(list), configured: true })
        .eq('id', 1)
        .select(CONFIG_COLUMNS.join(','));
    if (result.error) {
        return { error: result.error };
    }
    if ((result.data || []).length === 0) {
        return { error: { message: '配置不存在，保存失败' } };
    }
    return { error: null };
}

module.exports = { readFeatured, saveFeatured, parseKeys };
