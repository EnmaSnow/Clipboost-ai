# ClipBoost AI — starter web interface

This is a deployable static starter UI, not yet a complete cloud video-processing service. It does not upload videos, create clips, or publish to YouTube.

## Preview locally
Open `index.html` in a browser.

## Publish free with GitHub + Vercel
1. Create a GitHub repository and upload these files.
2. In Vercel, import that repository and deploy it as a static site.
3. Vercel will provide a public URL. To keep the app private, add authentication before using it with personal videos or accounts.

## Needed for the full product
- A secured backend and job queue for FFmpeg processing.
- Cloud object storage with automatic deletion/retention controls.
- A highlight-detection/transcription service.
- Google OAuth and YouTube Data API approval for uploading/scheduling.
- Authentication and secret management.

Free tiers have limits; continuous HD processing and storage are not guaranteed to be free. Never put API keys or OAuth client secrets in frontend files.
