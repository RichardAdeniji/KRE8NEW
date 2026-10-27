# Video Thumbnail Generation Setup

## Overview
The thumbnail service has been updated to use FFmpeg for video frame extraction. FFmpeg must be installed on the production server.

## Installation Instructions

### On Ubuntu/Debian:
```bash
sudo apt update
sudo apt install -y ffmpeg
```

### On CentOS/RHEL:
```bash
sudo yum install -y epel-release
sudo yum install -y ffmpeg
```

### On Amazon Linux 2:
```bash
sudo amazon-linux-extras install epel
sudo yum install -y ffmpeg
```

### Verify Installation:
```bash
ffmpeg -version
```

## Implementation Status

✅ **Completed:**
- `fluent-ffmpeg` package installed in backend
- `thumbnailService.js` updated with actual FFmpeg implementation
- Error handling and temp file cleanup included

🔧 **Remaining:**
- Install FFmpeg on production server (see commands above)

## Testing
After FFmpeg is installed on production, test by:
1. Creating a drop with a video file
2. Checking that a thumbnail is generated
3. Verifying the thumbnail appears in the profile drops grid

## Notes
- If FFmpeg is not installed, thumbnail generation will fail gracefully and fall back to client-side capture
- The code handles missing `fluent-ffmpeg` package with helpful error messages
