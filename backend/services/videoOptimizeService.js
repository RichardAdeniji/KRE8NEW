/**
 * Feed video optimization
 * Transcodes uploads to a mobile-friendly progressive MP4 so homepage
 * streams start faster without requiring HLS infrastructure.
 *
 * Targets: max 720p, H.264 + AAC, moov atom at front (faststart).
 */

const fs = require('fs');
const path = require('path');
const { randomUUID } = require('crypto');

const MAX_HEIGHT = 720;
const VIDEO_BITRATE = '2200k';
const AUDIO_BITRATE = '128k';
const PRESET = 'veryfast';

function ensureFfmpeg() {
  const ffmpeg = require('fluent-ffmpeg');
  try {
    const installer = require('@ffmpeg-installer/ffmpeg');
    if (installer && installer.path) {
      ffmpeg.setFfmpegPath(installer.path);
    }
  } catch (e) {
    // Fall back to system ffmpeg (Render apt install, local PATH)
  }
  return ffmpeg;
}

/**
 * @param {Buffer} videoBuffer
 * @param {string} [contentType]
 * @returns {Promise<{ buffer: Buffer, contentType: string, skipped?: boolean } | null>}
 */
async function optimizeVideoForFeed(videoBuffer, contentType) {
  if (!videoBuffer || !Buffer.isBuffer(videoBuffer) || videoBuffer.length < 32) {
    return null;
  }

  // Tiny clips: skip work if already small enough for mobile networks
  if (videoBuffer.length < 1.5 * 1024 * 1024) {
    return { buffer: videoBuffer, contentType: contentType || 'video/mp4', skipped: true };
  }

  let ffmpeg;
  try {
    ffmpeg = ensureFfmpeg();
  } catch (e) {
    console.warn('videoOptimize: ffmpeg unavailable', e.message);
    return null;
  }

  const id = `${Date.now()}-${randomUUID().slice(0, 8)}`;
  const tempDir = path.join('/tmp', 'kre8-vid');
  const inputPath = path.join(tempDir, `${id}-in`);
  const outputPath = path.join(tempDir, `${id}-out.mp4`);

  try {
    fs.mkdirSync(tempDir, { recursive: true });
    fs.writeFileSync(inputPath, videoBuffer);
  } catch (e) {
    console.error('videoOptimize: temp write failed', e);
    return null;
  }

  try {
    await new Promise((resolve, reject) => {
      ffmpeg(inputPath)
        .outputOptions([
          // Scale down only — never upscale
          `-vf scale=-2:'min(${MAX_HEIGHT},ih)'`,
          '-c:v libx264',
          `-preset ${PRESET}`,
          '-profile:v main',
          '-level 4.0',
          `-b:v ${VIDEO_BITRATE}`,
          '-maxrate 2800k',
          '-bufsize 4200k',
          '-c:a aac',
          `-b:a ${AUDIO_BITRATE}`,
          '-ac 2',
          '-movflags +faststart',
          '-pix_fmt yuv420p',
          // Drop secondary audio/subtitle streams for size
          '-map 0:v:0',
          '-map 0:a:0?',
          '-sn',
          '-dn',
        ])
        .output(outputPath)
        .on('end', resolve)
        .on('error', reject)
        .run();
    });

    const out = fs.readFileSync(outputPath);
    // If somehow larger, keep original
    if (out.length >= videoBuffer.length * 0.98) {
      return { buffer: videoBuffer, contentType: contentType || 'video/mp4', skipped: true };
    }
    return { buffer: out, contentType: 'video/mp4', skipped: false };
  } catch (err) {
    console.error('videoOptimize: transcode failed', err.message || err);
    return null;
  } finally {
    try {
      if (fs.existsSync(inputPath)) fs.unlinkSync(inputPath);
    } catch (_) {}
    try {
      if (fs.existsSync(outputPath)) fs.unlinkSync(outputPath);
    } catch (_) {}
  }
}

module.exports = {
  optimizeVideoForFeed,
  MAX_HEIGHT,
  VIDEO_BITRATE,
};
