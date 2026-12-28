const { S3Client, PutObjectCommand, DeleteObjectCommand, GetObjectCommand } = require('@aws-sdk/client-s3');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');

const r2Client = new S3Client({
  region: 'auto',
  endpoint: process.env.R2_ENDPOINT || `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: process.env.R2_ACCESS_KEY_ID,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
  },
});

const BUCKET_NAME = process.env.R2_BUCKET_NAME || 'kre8';

/** Public/versioned media can be cached aggressively. */
function cacheControlForKey(key, contentType) {
  const k = String(key || '');
  // Private drop content — still set short cache on signed GET via ResponseCacheControl
  if (k.includes('/private/') || k.startsWith('drops/private/')) {
    return 'private, max-age=300';
  }
  // Thumbnails, covers, avatars, public assets
  if (
    k.includes('thumbnail') ||
    k.includes('/public/') ||
    k.startsWith('avatars/') ||
    k.startsWith('blog-covers/') ||
    (contentType && String(contentType).startsWith('image/'))
  ) {
    return 'public, max-age=31536000, immutable';
  }
  return 'public, max-age=86400';
}

function safeDownloadFileName(name) {
  const raw = String(name || 'kre8-file').replace(/[\r\n"\\]/g, '_').trim();
  return raw.slice(0, 180) || 'kre8-file';
}

async function uploadToR2(fileBuffer, key, contentType) {
  try {
    const command = new PutObjectCommand({
      Bucket: BUCKET_NAME,
      Key: key,
      Body: fileBuffer,
      ContentType: contentType,
      CacheControl: cacheControlForKey(key, contentType),
    });

    await r2Client.send(command);

    const publicUrl = `${process.env.R2_PUBLIC_URL}/${key}`;
    return publicUrl;
  } catch (error) {
    console.error('Error uploading to R2:', error);
    throw new Error('Failed to upload file to R2');
  }
}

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
 * @param {string} key
 * @param {number} [expiresIn=3600]
 * @param {{ fileName?: string, forceDownload?: boolean }} [opts]
 */
async function getSignedR2Url(key, expiresIn = 3600, opts = {}) {
  try {
    const params = {
      Bucket: BUCKET_NAME,
      Key: key,
      ResponseCacheControl: 'private, max-age=300, s-maxage=300',
      ResponseExpires: new Date(Date.now() + expiresIn * 1000).toISOString(),
    };

    if (opts.forceDownload || opts.fileName) {
      const fileName = safeDownloadFileName(opts.fileName || key.split('/').pop());
      params.ResponseContentDisposition = `attachment; filename="${fileName}"`;
    }

    const command = new GetObjectCommand(params);
    const signedUrl = await getSignedUrl(r2Client, command, { expiresIn });
    return signedUrl;
  } catch (error) {
    console.error('Error generating signed URL:', error);
    throw new Error('Failed to generate signed URL');
  }
}

function extractKeyFromUrl(url) {
  if (!url) return null;

  try {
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

    const patterns = [
      new RegExp(`${BUCKET_NAME}/(.+)$`),
      new RegExp(`avatars/(.+)`),
      new RegExp(`profile-music/(.+)`),
      new RegExp(`cv-files/(.+)`),
      new RegExp(`portfolio-files/(.+)`),
      new RegExp(`blog-covers/(.+)`),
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
  BUCKET_NAME,
};
