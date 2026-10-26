/**
 * Thumbnail Generation Service
 * Extracts first frame from videos and generates optimized thumbnails
 */

const { v4: uuidv4 } = require('crypto');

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
 * Generate thumbnail from video buffer
 * Note: This requires FFmpeg to be installed on the server
 * For now, this is a placeholder that returns null
 * In production, you would use fluent-ffmpeg or similar
 */
async function generateVideoThumbnail(videoBuffer, contentType) {
  try {
    // Placeholder implementation
    // In production, you would:
    // 1. Save buffer to temp file
    // 2. Use fluent-ffmpeg to extract first frame
    // 3. Resize to appropriate dimensions (e.g., 480x480 or 480x270)
    // 4. Convert to JPEG with quality ~80%
    // 5. Return the buffer

    // For now, return null to indicate thumbnail generation is not available
    // The frontend will handle the fallback
    return null;
  } catch (error) {
    console.error('Error generating video thumbnail:', error);
    return null;
  }
}

/**
 * Generate thumbnail from image buffer
 * Resizes and optimizes the image for use as a thumbnail
 */
async function generateImageThumbnail(imageBuffer, contentType) {
  try {
    // Placeholder implementation
    // In production, you would use sharp or similar to:
    // 1. Resize to appropriate dimensions (e.g., 480x480)
    // 2. Convert to JPEG with quality ~80%
    // 3. Return the buffer

    // For now, return the original buffer
    // The frontend will handle display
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
