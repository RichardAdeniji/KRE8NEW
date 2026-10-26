const { S3Client, PutObjectCommand, DeleteObjectCommand, GetObjectCommand } = require('@aws-sdk/client-s3');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');

// Initialize R2 client
const r2Client = new S3Client({
  region: 'auto',
  endpoint: process.env.R2_ENDPOINT || `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: process.env.R2_ACCESS_KEY_ID,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
  },
});

const BUCKET_NAME = process.env.R2_BUCKET_NAME || 'kre8';

/**
 * Upload file to R2
 * @param {Buffer} fileBuffer - File buffer
 * @param {string} key - File key (path in bucket)
 * @param {string} contentType - MIME type
 * @returns {Promise<string>} Public URL of uploaded file
 */
async function uploadToR2(fileBuffer, key, contentType) {
  try {
    const command = new PutObjectCommand({
      Bucket: BUCKET_NAME,
      Key: key,
      Body: fileBuffer,
      ContentType: contentType,
    });

    await r2Client.send(command);
    
    // Return public URL (without bucket name in path for custom domain)
    const publicUrl = `${process.env.R2_PUBLIC_URL}/${key}`;
    return publicUrl;
  } catch (error) {
    console.error('Error uploading to R2:', error);
    throw new Error('Failed to upload file to R2');
  }
}

/**
 * Delete file from R2
 * @param {string} key - File key to delete
 * @returns {Promise<void>}
 */
async function deleteFromR2(key) {
  try {
    const command = new DeleteObjectCommand({
      Bucket: BUCKET_NAME,
      Key: key,
    });

    await r2Client.send(command);
  } catch (error) {
    console.error('Error deleting from R2:', error);
    throw new Error('Failed to delete file from R2');
  }
}

/**
 * Get signed URL for private file (optional)
 * @param {string} key - File key
 * @param {number} expiresIn - URL expiration in seconds (default: 3600)
 * @returns {Promise<string>} Signed URL
 */
async function getSignedR2Url(key, expiresIn = 3600) {
  try {
    const command = new GetObjectCommand({
      Bucket: BUCKET_NAME,
      Key: key,
      ResponseCacheControl: 'public, max-age=300, s-maxage=600',
      ResponseExpires: new Date(Date.now() + expiresIn * 1000).toISOString(),
    });

    const signedUrl = await getSignedUrl(r2Client, command, { expiresIn });
    return signedUrl;
  } catch (error) {
    console.error('Error generating signed URL:', error);
    throw new Error('Failed to generate signed URL');
  }
}

/**
 * Extract key from R2 URL
 * @param {string} url - Full R2 URL
 * @returns {string} File key
 */
function extractKeyFromUrl(url) {
  if (!url) return null;
  
  try {
    // Handle new format: {R2_PUBLIC_URL}/{key} (no bucket name)
    if (url.includes('/avatars/')) {
      return url.split('/avatars/')[1];
    }
    if (url.includes('/profile-music/')) {
      return url.split('/profile-music/')[1];
    }
    if (url.includes('/cv-files/')) {
      return url.split('/cv-files/')[1];
    }
    if (url.includes('/portfolio-files/')) {
      return url.split('/portfolio-files/')[1];
    }
    if (url.includes('/blog-covers/')) {
      return 'blog-covers/' + url.split('/blog-covers/')[1];
    }
    
    // Handle old format with bucket name for backward compatibility
    const patterns = [
      new RegExp(`${BUCKET_NAME}/(.+)$`),
      new RegExp(`avatars/(.+)`),
      new RegExp(`profile-music/(.+)`),
      new RegExp(`cv-files/(.+)`),
      new RegExp(`portfolio-files/(.+)`),
      new RegExp(`blog-covers/(.+)`)
    ];
    
    for (const pattern of patterns) {
      const match = url.match(pattern);
      if (match) {
        if (pattern.source.includes('blog-covers')) return 'blog-covers/' + match[1];
        return match[1];
      }
    }
    
    return null;
  } catch (error) {
    console.error('Error extracting key from URL:', error);
    return null;
  }
}

module.exports = {
  uploadToR2,
  deleteFromR2,
  getSignedR2Url,
  extractKeyFromUrl,
  BUCKET_NAME
};
