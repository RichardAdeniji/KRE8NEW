export function isVideoOrAudioMime(mime = '') {
  const m = String(mime || '').toLowerCase();
  return m.startsWith('video/') || m.startsWith('audio/');
}

export function isVideoOrAudioFileName(name = '') {
  const n = String(name || '').split('?')[0].toLowerCase();
  return /\.(mp4|webm|mov|m4v|mkv|avi|mp3|wav|m4a|aac|flac|ogg|opus)$/i.test(n);
}

export function isStreamOnlyAsset(asset = {}) {
  if (isVideoOrAudioMime(asset.contentType)) return true;
  if (isVideoOrAudioFileName(asset.fileName)) return true;
  if (asset.assetType === 'video' || asset.assetType === 'audio') return true;
  return false;
}

/** Categories that are stream-only (no Download button in Library). */
export function isStreamOnlyCategory(category = '') {
  const c = String(category || '').toLowerCase().trim();
  if (!c) return false;
  if (c === 'video content' || c === 'music') return true;
  if (c.includes('video') && !c.includes('tutorial')) return true;
  if (c.includes('music') || c.includes('audio')) return true;
  return false;
}

export function mediaKind(asset = {}) {
  const mime = String(asset.contentType || '').toLowerCase();
  const name = String(asset.fileName || '');
  if (mime.startsWith('audio/') || /\.(mp3|wav|m4a|aac|flac|ogg|opus)$/i.test(name)) {
    return 'audio';
  }
  if (mime.startsWith('video/') || /\.(mp4|webm|mov|m4v|mkv|avi)$/i.test(name)) {
    return 'video';
  }
  if (isStreamOnlyAsset(asset)) return 'video';
  return 'file';
}
