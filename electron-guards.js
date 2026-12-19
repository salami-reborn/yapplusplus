function isSafeAssetName(assetName) {
    return typeof assetName === 'string' && assetName.length > 0
        && !/[\\/]/.test(assetName) && assetName !== '.' && assetName !== '..'
        && /\.(png|jpe?g|gif|webp)$/i.test(assetName);
}

function normalizePluginFilename(filename) {
    if (typeof filename !== 'string' || !/^[a-zA-Z0-9_-][a-zA-Z0-9._-]{0,79}$/i.test(filename)) return null;
    return filename.toLowerCase().endsWith('.js') ? filename : `${filename}.js`;
}

function isSafeUpdatePath(filePath) {
    return typeof filePath === 'string' && !filePath.includes('\\')
        && /^(app\.js|main\.js|preload\.js|electron-guards\.js|screen-picker-preload\.js|html\/client\.html|assets\/[^/]+|plugins\/[^/]+|themes\/[^/]+)$/.test(filePath)
        && filePath.split('/').every(part => part && part !== '.' && part !== '..');
}

function parseUpdateManifest(manifest) {
    if (!manifest || typeof manifest !== 'object' || Array.isArray(manifest)) {
        throw new Error('Update manifest is invalid.');
    }
    const entries = Object.entries(manifest);
    if (!entries.length || entries.some(([filePath, hash]) =>
        !isSafeUpdatePath(filePath) || typeof hash !== 'string' || !/^[a-f0-9]{40}$/.test(hash))) {
        throw new Error('Update manifest contains invalid files.');
    }
    return entries.map(([filePath, sha]) => ({ type: 'blob', path: filePath, sha }));
}

module.exports = { isSafeAssetName, normalizePluginFilename, isSafeUpdatePath, parseUpdateManifest };
