/**
 * Digital download route for Drop assets.
 * Allowed for: free Drops, Drop owners, and buyers with an active digital entitlement.
 * Framed-print buyers do not get digital entitlement and cannot download.
 */

const { hasEntitlement } = require('../services/entitlementService');
const { getSignedR2Url } = require('../services/storage');
const { mediaKind } = require('../utils/mediaKind');

function attachDropAssetDownload(router) {
  router.get('/:id/assets/:assetId/download', async (req, res) => {
    try {
      const { id: dropId, assetId } = req.params;
      const userId = req.user && req.user.userId;

      const drop = await req.prisma.drop.findUnique({
        where: { id: dropId },
        select: { id: true, creatorId: true, price: true, status: true },
      });
      if (!drop) {
        return res.status(404).json({ success: false, message: 'Drop not found' });
      }

      const asset = await req.prisma.dropAsset.findFirst({
        where: { id: assetId, dropId },
      });
      if (!asset) {
        return res.status(404).json({ success: false, message: 'Asset not found' });
      }

      const free = !(Number(drop.price) > 0);
      const isOwner = !!(userId && drop.creatorId === userId);
      let entitled = false;
      if (userId && !isOwner && !free) {
        entitled = await hasEntitlement(req.prisma, userId, dropId);
      }

      if (!free && !isOwner && !entitled) {
        return res.status(403).json({
          success: false,
          code: 'NOT_ENTITLED',
          message: 'Purchase this Drop digitally to download files.',
        });
      }

      if (!asset.storageKey) {
        return res.status(404).json({
          success: false,
          message: 'File not available for download',
        });
      }

      const expiresIn = 60 * 15;
      const signedUrl = await getSignedR2Url(asset.storageKey, expiresIn, {
        forceDownload: true,
        fileName: asset.fileName || 'kre8-file',
      });
      return res.json({
        success: true,
        url: signedUrl,
        expiresIn,
        fileName: asset.fileName,
        contentType: asset.contentType,
        mediaKind: mediaKind(asset),
        allowDownload: true,
      });
    } catch (error) {
      console.error('Download URL error:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to generate download link',
      });
    }
  });
}

module.exports = { attachDropAssetDownload };
