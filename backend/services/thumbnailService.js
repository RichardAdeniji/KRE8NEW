/**
 * Thumbnail Generation Service
 * Extracts first frame from videos and generates optimized thumbnails
 */

const { randomUUID } = require('crypto');
const fs = require('fs');
const path = require('path');

/**
 * Check if content type is video
 */
function isVideoContentType(contentType) {
  if (!contentType) return false;
  return contentType.startsWith('video/');
}

/**
 * Check if content type is image
 */
function isImageContentType(contentType) {
  if (!contentType) return false;
  return contentType.startsWith('image/');
}

/**
 * Generate thumbnail from video buffer using FFmpeg
 */
async function generateVideoThumbnail(videoBuffer, contentType) {
  try {
    const ffmpeg = require('fluent-ffmpeg');
    const ffmpegPath = require('@ffmpeg-installer/ffmpeg').path;
    ffmpeg.setFfmpegPath(ffmpegPath);
    
    const tempDir = '/tmp';
    const timestamp = Date.now();
    const videoPath = path.join(tempDir, `${timestamp}-video.mp4`);
    const thumbnailPath = path.join(tempDir, `${timestamp}-thumb.jpg`);

    // Write video buffer to temp file
    fs.writeFileSync(videoPath, videoBuffer);

    return new Promise((resolve, reject) => {
      ffmpeg(videoPath)
        .screenshots({
          count: 1,
          folder: tempDir,
          filename: `${timestamp}-thumb.jpg`,
          size: '480x?',
        })
        .on('end', () => {
          try {
            // Read the generated thumbnail
            const thumbBuffer = fs.readFileSync(thumbnailPath);
            
            // Cleanup temp files
            fs.unlinkSync(videoPath);
            fs.unlinkSync(thumbnailPath);
            
            resolve(thumbBuffer);
          } catch (cleanupError) {
            console.error('Cleanup error:', cleanupError);
            // Still return the thumbnail even if cleanup fails
            try {
              const thumbBuffer = fs.readFileSync(thumbnailPath);
              resolve(thumbBuffer);
            } catch (readError) {
              reject(readError);
            }
          }
        })
        .on('error', (err) => {
          console.error('FFmpeg error:', err);
          // Cleanup temp files on error
          try {
            if (fs.existsSync(videoPath)) fs.unlinkSync(videoPath);
            if (fs.existsSync(thumbnailPath)) fs.unlinkSync(thumbnailPath);
          } catch (cleanupError) {
            console.error('Cleanup error after FFmpeg error:', cleanupError);
          }
          reject(err);
        });
    });
  } catch (error) {
    if (error.code === 'MODULE_NOT_FOUND') {
      console.warn('@ffmpeg-installer/ffmpeg not installed. Install with: npm install @ffmpeg-installer/ffmpeg');
    } else {
      console.error('Error generating video thumbnail:', error);
    }
    return null;
  }
}

/**
 * Generate thumbnail from image buffer
 * For now, returns the original buffer (image optimization requires sharp package)
 */
async function generateImageThumbnail(imageBuffer, contentType) {
  try {
    // For image optimization, you would use sharp package
    // npm install sharp
    // Currently returns original buffer
    return imageBuffer;
  } catch (error) {
    console.error('Error generating image thumbnail:', error);
    return null;
  }
}

/**
 * Generate thumbnail from asset buffer
 * Automatically detects content type and calls appropriate generator
 */
async function generateThumbnail(buffer, contentType) {
  if (!buffer || !contentType) {
    return null;
  }

  if (isVideoContentType(contentType)) {
    return await generateVideoThumbnail(buffer, contentType);
  }

  if (isImageContentType(contentType)) {
    return await generateImageThumbnail(buffer, contentType);
  }

  return null;
}

/**
 * Generate thumbnail storage key
 */
function generateThumbnailKey(dropId, assetId) {
  const timestamp = Date.now();
  return `drops/thumbnails/${dropId}/${assetId}-${timestamp}.jpg`;
}

module.exports = {
  isVideoContentType,
  isImageContentType,
  generateVideoThumbnail,
  generateImageThumbnail,
  generateThumbnail,
  generateThumbnailKey,
};
