/** Detect stream-only media (video / audio) — no file download for buyers. */

function isVideoOrAudioMime(mime = '') {
  const m = String(mime || '').toLowerCase();
  return m.startsWith('video/') || m.startsWith('audio/');
}

function isVideoOrAudioFileName(name = '') {
  const n = String(name || '').split('?')[0].toLowerCase();
  return /\.(mp4|webm|mov|m4v|mkv|avi|mp3|wav|m4a|aac|flac|ogg|opus)$/i.test(n);
}

function isStreamOnlyAsset(asset = {}) {
  if (isVideoOrAudioMime(asset.contentType)) return true;
  if (isVideoOrAudioFileName(asset.fileName)) return true;
  if (asset.assetType === 'video' || asset.assetType === 'audio') return true;
  return false;
}

function mediaKind(asset = {}) {
  const mime = String(asset.contentType || '').toLowerCase();
  if (mime.startsWith('audio/') || isVideoOrAudioFileName(asset.fileName) && /\.(mp3|wav|m4a|aac|flac|ogg|opus)$/i.test(String(asset.fileName || ''))) {
    return 'audio';
  }
  if (mime.startsWith('video/') || isVideoOrAudioFileName(asset.fileName)) return 'video';
  if (isStreamOnlyAsset(asset)) return 'video';
  return 'file';
}

module.exports = {
  isVideoOrAudioMime,
  isVideoOrAudioFileName,
  isStreamOnlyAsset,
  mediaKind,
};
