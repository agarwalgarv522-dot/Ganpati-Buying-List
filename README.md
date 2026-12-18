# Ganpati Cloth Store — Buying list

A phone-first, single-page purchase planner. No build, account, server database or paid service is needed. The initial list is empty.

## Publish on GitHub Pages

1. Unzip the download. Find the folder containing index.html.
2. Sign in to GitHub and [create a public repository](https://github.com/new) named buying-list. Keep it empty. The site and code will be public. Never upload your backup or shop photos to the repository.
3. Use **uploading an existing file** or **Add file → Upload files**. Select all nine extracted files together, including both PNGs. Commit to main. Check that index.html appears at the repository root.
4. Open **Settings → Pages**. Under **Build and deployment**, choose **Deploy from a branch**, select **main** and **/(root)**, then **Save**.
5. Wait for deployment to finish and open **Visit site**. The URL is https://YOUR-USERNAME.github.io/buying-list/ with your GitHub username. If you chose a different repository name, change the last path segment too.

[GitHub Pages publishing guide](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## Install before your trip

- Android Chrome — Open the published link, tap ⋮ → Add to Home screen → Install. Some versions show Install app directly.
- iPhone Safari — Open the link, tap Share → Add to Home Screen, enable Open as Web App if offered, then Add.
- Launch from the new icon while online and wait for **Offline ready**. Try reopening in airplane mode. Use this installed copy for entries because browser and installed storage can be separate. Opening the HTML file directly does not enable offline installation.

## In the market

- Tap **Add item**. Meters accept three decimal places. Pieces and bundles take whole numbers. Enter the rate per selected unit in rupees. Each line rounds to the nearest paisa.
- Tap the pencil to edit or delete. Change status directly on a card. Tap the photo to zoom, use + or − and drag to pan.
- The top estimate includes all statuses, including Received. Search, status and category narrow the subtotal. The share icon exports only visible records in the selected order, including notes and rates. Review before sharing. Use Copy or CSV if native sharing is unavailable.
- The database icon opens **Backup & restore**. Download JSON regularly and keep a private copy elsewhere. Restore checks the file and asks before replacing the full list. CSV cannot restore photos.

## Storage and updates

Records and JPEG photos (maximum 960 pixels on the longest edge, quality 0.75) stay in IndexedDB on this device. There is no cloud sync. Clearing site data, private browsing or browser eviction may erase the list. Where estimates are available, a warning appears at 80% quota usage or below 10 MiB free. Photo backups can be large and need extra memory. Back up before changing devices, browsers, domains or repository names.

For local testing run `python3 -m http.server 8000` in the extracted directory and open http://localhost:8000/. For updates, increment the version suffix in sw.js and commit all changed files. Open online, close all app windows and tabs, then reopen to activate the new cache.
Version 1.0
