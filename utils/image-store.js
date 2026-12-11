// 用户上传的产品图片：选图 -> 压缩 -> base64 data URL -> 存数据库 text 字段。
// 之所以不落云存储：当前 SDK 的小程序 fetch 不支持 ArrayBuffer/FormData body，
// 且存储图片只有 1 小时签名 URL，个人记录场景用压缩后的 data URL 更稳、打开即在。

const MAX_EDGE = 1000;      // 长边压缩上限（px）
const QUALITY = 75;         // JPEG 质量

function chooseImage() {
    return new Promise((resolve) => {
        wx.chooseMedia({
            count: 1,
            mediaType: ['image'],
            sourceType: ['album', 'camera'],
            sizeType: ['compressed'],
            success: (res) => {
                const file = res && res.tempFiles && res.tempFiles[0];
                resolve(file ? { tempFilePath: file.tempFilePath } : null);
            },
            fail: () => resolve(null),
        });
    });
}

function getImageInfo(src) {
    return new Promise((resolve, reject) => {
        wx.getImageInfo({ src, success: resolve, fail: reject });
    });
}

function canvasToDataURL(canvas, width, height) {
    return new Promise((resolve, reject) => {
        wx.canvasToTempFilePath({
            canvas,
            x: 0,
            y: 0,
            width,
            height,
            destWidth: width,
            destHeight: height,
            fileType: 'jpg',
            quality: QUALITY,
            success: (res) => resolve(res.tempFilePath),
            fail: reject,
        });
    });
}

function readAsBase64(filePath) {
    return new Promise((resolve, reject) => {
        wx.getFileSystemManager().readFile({
            filePath,
            encoding: 'base64',
            success: (res) => resolve(res.data),
            fail: reject,
        });
    });
}

function mimeOf(filePath) {
    const lower = (filePath || '').toLowerCase();
    if (lower.indexOf('.png') !== -1) return 'data:image/png;base64,';
    return 'data:image/jpeg;base64,';
}

// 压缩图片并返回可直接作为 <image src> 的 data URL。
async function pickCompressedImage() {
    const picked = await chooseImage();
    if (!picked || !picked.tempFilePath) return null;
    const src = picked.tempFilePath;

    let width = MAX_EDGE;
    let height = MAX_EDGE;
    try {
        const info = await getImageInfo(src);
        const ratio = Math.min(1, MAX_EDGE / Math.max(info.width || MAX_EDGE, info.height || MAX_EDGE));
        width = Math.max(1, Math.round((info.width || MAX_EDGE) * ratio));
        height = Math.max(1, Math.round((info.height || MAX_EDGE) * ratio));
    } catch (e) {
        // 拿不到尺寸就用上限，交给 canvas 兜底
    }

    let finalPath = src;
    try {
        const canvas = wx.createOffscreenCanvas({ type: '2d', width, height });
        const image = canvas.createImage();
        await new Promise((resolve, reject) => {
            image.onload = resolve;
            image.onerror = reject;
            image.src = src;
        });
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, width, height);
        ctx.drawImage(image, 0, 0, width, height);
        finalPath = await canvasToDataURL(canvas, width, height);
    } catch (e) {
        // 离屏 canvas 不可用时退回原图（chooseMedia 已用 compressed）
        finalPath = src;
    }

    const base64 = await readAsBase64(finalPath);
    return mimeOf(finalPath) + base64;
}

module.exports = { pickCompressedImage };
