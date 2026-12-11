// 用户自建配件记录：纯用户数据，owner 由服务端 DEFAULT auth.uid() + RLS 决定，客户端绝不传 owner_id。
const { cloud } = require('./cloud');

const USER_PRODUCT_COLUMNS = ['id', 'name', 'category', 'description', 'image_path', 'created_at'];

function mapUserProduct(row) {
    return {
        id: row.id,
        source: 'user',
        name: row.name,
        category: row.category || '未分类',
        description: row.description || '',
        imagePath: row.image_path || '',
        specs: '',
        hot: false,
        sortOrder: 0,
        createdAt: row.created_at || '',
    };
}

// 列出当前用户创建的配件（RLS 保证只看得到自己的）。
async function listUserProducts() {
    const result = await cloud.database
        .from('user_products')
        .select(USER_PRODUCT_COLUMNS.join(','))
        .order('created_at', { ascending: false });
    if (result.error) {
        return { data: null, error: result.error };
    }
    return { data: (result.data || []).map(mapUserProduct), error: null };
}

// 新建一条配件记录。owner_id 省略，交给数据库 DEFAULT auth.uid() 填充。
async function createUserProduct({ name, category, description, imagePath }) {
    const payload = {
        name,
        category: category || '未分类',
        description: description || '',
    };
    if (imagePath) payload.image_path = imagePath;
    const result = await cloud.database
        .from('user_products')
        .insert(payload)
        .select(USER_PRODUCT_COLUMNS.join(','));
    if (result.error) {
        return { data: null, error: result.error };
    }
    const rows = result.data || [];
    return { data: rows.length > 0 ? mapUserProduct(rows[0]) : null, error: null };
}

// 删除一条自己的记录（RLS 保证只能删自己的）。
async function removeUserProduct(id) {
    const result = await cloud.database
        .from('user_products')
        .delete()
        .eq('id', id)
        .select('id');
    if (result.error) {
        return { error: result.error };
    }
    return { removed: (result.data || []).length, error: null };
}

module.exports = {
    listUserProducts,
    createUserProduct,
    removeUserProduct,
    mapUserProduct,
};
