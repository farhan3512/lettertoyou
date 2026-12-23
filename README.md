# Lettertoyou

A romantic digital-letter maker. Create a letter, add photos and optional music, choose a template and font, then publish a unique URL and QR code.

## Run locally

1. Install Node.js 18 or newer.
2. Unzip this project and open a terminal in the `lettertoyou` folder.
3. Run:

   ```bash
   npm install
   npm start
   ```

4. Visit http://localhost:3000

## Publish it online (so links work for everyone)

This app needs a persistent Node.js host and persistent disk because letters and uploaded media are stored on disk.

A straightforward option is Render:
1. Create a new **Web Service** and connect this project repository (upload the files to a Git repository first).
2. Build command: `npm install`
3. Start command: `npm start`
4. Add a **Persistent Disk** mounted at `/opt/render/project/src/data`.
5. Add environment variable `DATA_DIR=/opt/render/project/src/data`.
6. Deploy. Your public Render URL is the base for all generated letter links.

Do not use an ephemeral filesystem for production: stored letters and uploads can disappear when the service restarts or redeploys. Back up the `data` directory regularly.

## Notes

- Anyone who has a published link can view that letter. Do not include sensitive or confidential information.
- Photos and audio uploads are limited to 12 MB per file. Up to six photos plus one audio file are accepted.
- The QR code is generated in the browser from the published URL. The QR library is loaded from a CDN, so QR generation requires internet access.
- This starter project does not include user accounts, editing/deleting published letters, moderation, or end-to-end encryption.
- Uploaded files are served publicly by their generated URL. Share links are unlisted, not private.
