const { cloud } = require('./cloud');
const { createTableAccess } = require('./workbuddy-data-access');

const PARTS_COLUMNS = ['id', 'name', 'category', 'description', 'image_path', 'specs', 'hot', 'sort_order'];

function mapPart(row) {
    return {
        id: row.id,
        name: row.name,
        category: row.category,
        description: row.description || '',
        imagePath: row.image_path || '',
        specs: row.specs || '',
        hot: !!row.hot,
        sortOrder: Number(row.sort_order) || 0,
    };
}

const partsStore = createTableAccess(cloud, {
    table: 'parts',
    columns: PARTS_COLUMNS,
    fromRow: mapPart,
    orderBy: { column: 'sort_order', ascending: true },
});

module.exports = {
    cloud,
    partsStore,
    mapPart,
};
