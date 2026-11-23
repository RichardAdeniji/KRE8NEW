/**
 * Attach progressive or HLS playback to a <video> element.
 * Safari: native HLS. Chrome/Firefox/Android: hls.js when needed.
 */

function canPlayNativeHls(video) {
  if (!video || typeof video.canPlayType !== 'function') return false;
  var t = video.canPlayType('application/vnd.apple.mpegurl');
  return t === 'probably' || t === 'maybe';
}

function isHlsUrl(url) {
  if (!url) return false;
  var clean = String(url).split('?')[0].toLowerCase();
  return clean.indexOf('.m3u8') !== -1;
}

/**
 * @param {HTMLVideoElement} video
 * @param {{ kind?: string, url: string }} playback
 * @returns {Promise<{ destroy: function }|null>}
 */
export async function attachPlayback(video, playback) {
  if (!video || !playback || !playback.url) return null;

  var url = playback.url;
  var kind = playback.kind || playback.protocol || (isHlsUrl(url) ? 'hls' : 'progressive');

  // Tear down any previous attachment stored on the element
  if (video.__kre8Playback && typeof video.__kre8Playback.destroy === 'function') {
    try {
      video.__kre8Playback.destroy();
    } catch (e) {
      /* ignore */
    }
    video.__kre8Playback = null;
  }

  if (kind === 'hls' || isHlsUrl(url)) {
    if (canPlayNativeHls(video)) {
      video.src = url;
      var nativeHandle = {
        destroy: function () {
          try {
            video.removeAttribute('src');
            video.load();
          } catch (e2) {
            /* ignore */
          }
        },
      };
      video.__kre8Playback = nativeHandle;
      return nativeHandle;
    }

    try {
      var HlsMod = await import('hls.js');
      var Hls = HlsMod.default || HlsMod;
      if (Hls && Hls.isSupported && Hls.isSupported()) {
        var hls = new Hls({
          enableWorker: true,
          lowLatencyMode: false,
          maxBufferLength: 20,
        });
        hls.loadSource(url);
        hls.attachMedia(video);
        var hlsHandle = {
          destroy: function () {
            try {
              hls.destroy();
            } catch (e3) {
              /* ignore */
            }
            try {
              video.removeAttribute('src');
              video.load();
            } catch (e4) {
              /* ignore */
            }
          },
        };
        video.__kre8Playback = hlsHandle;
        return hlsHandle;
      }
    } catch (err) {
      console.warn('hls.js load failed, falling back to src', err);
    }
  }

  // Progressive MP4/audio or last-resort
  video.src = url;
  var progressiveHandle = {
    destroy: function () {
      try {
        video.removeAttribute('src');
        video.load();
      } catch (e5) {
        /* ignore */
      }
    },
  };
  video.__kre8Playback = progressiveHandle;
  return progressiveHandle;
}

export function detachPlayback(video) {
  if (!video) return;
  if (video.__kre8Playback && typeof video.__kre8Playback.destroy === 'function') {
    try {
      video.__kre8Playback.destroy();
    } catch (e) {
      /* ignore */
    }
    video.__kre8Playback = null;
  } else {
    try {
      video.pause();
      video.removeAttribute('src');
      video.load();
    } catch (e2) {
      /* ignore */
    }
  }
}
