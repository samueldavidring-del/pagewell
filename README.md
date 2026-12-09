# Pagewell

A personal reading tracker: daily page logs for print books, Kindle and audiobook %,
pages and books for any time frame, and the Hundred Shelf (100 classics to read or listen to).

## Status
- `icons/` — app icon (open book), all web sizes plus the 1024 px master.
- `manifest.webmanifest` — lets the site install to the iPhone home screen.
- `reference/claude-artifact.html` — the current working version, which runs as a Claude artifact.
  Its storage uses Claude's artifact database (`window.claude.use`), so it doesn't run on its own yet.

## Next steps
1. Swap the storage layer to Supabase (free tier) and move the existing reading data over.
2. Publish with GitHub Pages or Vercel, then on iPhone: Safari → Share → Add to Home Screen.
