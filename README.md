# Pagewell

A personal reading tracker: daily page logs for print books, Kindle and audiobook %,
pages and books for any time frame, and the Hundred Shelf (100 classics to read or listen to).

## What's here
- `index.html` — the app. Storage and sign-in use Supabase.
- `supabase/schema.sql` — run once in Supabase's SQL Editor to create the table.
- `supabase/delete_account.sql` — run once so people can delete their own account from the app.
- `supabase/audiobook_lengths.sql` — run once to create the shared store of audiobook lengths.
- `supabase/functions/audiobook-length/` — looks up an audiobook's length on Hardcover. Deploy it as an Edge Function
  named `audiobook-length` with "Verify JWT" off, and add the secret `HARDCOVER_TOKEN` (scope `read:catalog`; tokens expire, so
  renew it). Without it, the app falls back to estimating from page counts.
- `privacy.html` — the privacy policy (linked from sign-in and Account & backup).
- `icons/`, `manifest.webmanifest` — app icon and home-screen install settings.
- `reference/claude-artifact.html` — the earlier version that ran as a Claude artifact.

## Install on iPhone
Open the site in Safari → Share → Add to Home Screen.

## Moving data
In the old version, use Backup → Download backup (or Copy backup).
In Pagewell, sign in, then use Restore at the bottom of the page.
