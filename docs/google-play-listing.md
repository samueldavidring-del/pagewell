# Pagewell — Google Play listing

Paste these into Play Console. Character counts were checked against Google's limits.

## Store listing (Grow users → Store presence → Main store listing)
| Field | Value |
|---|---|
| App name (30) | Pagewell: Reading Log |
| Short description (80) | Log your pages each day, keep a reading streak and find your next book. |
| App icon | `docs/google-play/app-icon-512.png` (512 × 512) |
| Feature graphic | `docs/google-play/feature-graphic.png` (1024 × 500) |
| Phone screenshots | 2–8 images. Google allows at most a 2:1 ratio, so the iPhone set (1206 × 2622) won't upload; use 1080 × 2160 copies. |
| Category | Books & Reference |
| Email | feedback@pagewellapp.com |
| Website | https://pagewellapp.com/ |
| Privacy policy | https://pagewellapp.com/privacy.html |

**Full description (4,000)**
```
Pagewell is a reading log built around one idea: read a little, most days. Instead of timing your sessions, it shows how many pages you read and how many days you showed up, so you can see your consistency grow week by week.

LOG IN SECONDS
• Type the page you're on, or your Kindle or audiobook %, and Pagewell works out what you read today
• Paper books, ebooks and audiobooks all count
• Listening time worked out for you, with the option to count audiobooks as pages
• Skipped a few days? Log where you are now. Keep it as one big day, or spread the pages over the days you missed
• Scan the barcode on a paper book to add it with its title, author, page count and cover

SEE YOUR READING
• Pages and books for this week, this month, this year or any dates you choose
• A daily chart that shows exactly which books you read on which days
• A page for every book: how long it took, your pace, your biggest day and every entry
• Filter and sort everything you've read by date, format, status, rating or pace

STAY CONSISTENT
• A home-screen widget with your pages this week, the days you read, your streak and your current book
• An optional evening reminder that names the books you're reading
• Goals for books, pages, listening hours or reading days, by the week, month, year or your own dates, with what it takes to get there
• A small celebration when you finish a book, and a picture of it to share if you like

BRING YOUR HISTORY
• Import your library from a Goodreads export or your Libby timeline
• Load the Kindle and Audible data you can request from Amazon to fill in the real days you read and listened
• You see every book before it's saved, and importing twice never creates duplicates

FIND WHAT TO READ NEXT
• Answer five quick questions and get a list of 10, 20, 50 or 100 books chosen around your tastes and the books you've already read, with a reason for every pick
• Or work through the Classic 100, a hundred books worth a lifetime
• Search almost any book to start it, with page counts and covers filled in for you

PRIVATE BY DESIGN
• No ads, no tracking and no social feed
• Your reading log is yours alone. Download a full backup or delete your account at any time from Settings

Pagewell works on Android, iPhone and the web, and your log stays in sync between them.
```

## App content (Policy → App content)
- **Privacy policy:** the URL above.
- **App access:** "All or some functionality is restricted". Give the same demo account as for Apple, with the steps from the App Store review notes (the widget is added by long-pressing the home screen → Widgets → Pagewell).
- **Ads:** No.
- **Content rating:** category *Reference, News, or Educational*. Answer No to violence, sexuality, language, controlled substances, gambling. Users can't talk to each other or share content; no location sharing; no purchases. Expect *Everyone* / PEGI 3.
- **Target audience:** 13 and over. Not designed for children.
- **News app:** No. **Government app:** No. **Financial features:** none. **Health:** none.
- **Account deletion:** Yes, users can create an account. Deletion URL: https://pagewellapp.com/privacy.html#delete (the "Deleting your account" section explains Settings → Delete your account, which works on the website too).

## Data safety
- Does the app collect or share any of the required user data types? **Yes** (collects; does not share).
- Is all collected data encrypted in transit? **Yes**.
- Do you provide a way for users to request that their data be deleted? **Yes**.

| Data type | Collected | Shared | Optional? | Purpose |
|---|---|---|---|---|
| Personal info → Email address | Yes | No | Required | App functionality, Account management |
| Personal info → User IDs | Yes | No | Required | App functionality, Account management |
| App activity → Other user-generated content (books, reading progress, ratings, lists) | Yes | No | Required | App functionality |

Everything else: not collected. Camera images are read on the phone for the barcode only and never leave it. Book searches go straight to Open Library and aren't stored.

## Testing before production
Google requires new personal developer accounts to run a **closed test with at least 12 testers, opted in for 14 days in a row**, before the app can go to production. Internal testing (up to 100 testers, no review) doesn't count toward it but is the fastest way to try a build yourself.
