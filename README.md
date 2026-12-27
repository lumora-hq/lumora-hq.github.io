# Lumora website

The site at <https://lumorahq.xyz/>: the home page, a page each for Lumora Present, Lumora Live, Lumora Watch, Lumora Teach and Lumora Display, the blog, Download, and the Privacy and Support pages the App Store listings point to.

It is plain HTML, one stylesheet and one small script, and one more of each on the five app pages for their simulations. Nothing is loaded from another site: no fonts, analytics or trackers.

| Path | What is there |
|---|---|
| `src/pages/` | One file per page. Its first line is a comment holding the page's `out` path, `title` and `description`. `"play": "teach"` (or `present`, `live`, `watch`, `display`) names the simulation that `{{playground}}` puts on the page. |
| `src/blog/` | One Markdown file per blog post, and `blog.json`, which says what the blog's front page shows. See [Writing a post](#writing-a-post). |
| `src/partials/` | The head, nav and footer every page shares, and `stores.html`, the App Store and Google Play buttons on the Teach page. They are plain labels until Teach is in a store: then put a link to the store inside each one. |
| `src/site.json` | The links the pages use (GitHub, issues, the docs) and the copyright year. |
| `assets/site.css` | The stylesheet. Colours, radii and timings follow [lumora-hq/design](https://github.com/lumora-hq/design). |
| `assets/site.js` | The tours, the demos and the pointer light on cards. |
| `src/partials/playground.html`, `play-*.html` | The simulations on the five app pages: the frame they share, and one app each. |
| `assets/play.css`, `assets/play.js` | How the simulations look and work. What each one shows, step by step, is the `SHOWS` list in the script. |
| `assets/play-vine.js` | The strokes of the vine in Teach's simulation. |
| `assets/blog.css` | How the blog looks. |
| `assets/img/` | Real screenshots of the apps and the sample footage's stills. |
| `tools/build.mjs` | Puts each page together and writes it at the repository root. |
| `tools/blog.mjs` | Makes the blog's front page, its posts and its RSS feed for `build.mjs`. |

## Changing a page

Edit the file in `src/pages/` (never the built `.html` at the root), then build:

```sh
node tools/build.mjs
```

Build after changing a stylesheet or a script in `assets/` too: their addresses in the pages carry a hash of their contents, so that nobody sees a new page with an old stylesheet.

`node tools/build.mjs --check` fails if a built page is out of date. To look at the site, serve the folder and open <http://localhost:5320/>:

```sh
python3 -m http.server 5320
```

## Writing a post

Add `src/blog/<address>.md`; the file's name is the post's address, `/blog/<address>/`. Its first line is a comment holding `title`, `summary`, `app` (`present`, `live`, `watch`, `teach`, `display` or `project`), `date` and `cover`, a picture's path or `icons`. These may be added: `alt` for the cover, `position` for how it is cropped, `small` for a smaller copy, and `standfirst` for an opening line that differs from the summary.

Below it, leave an empty line between paragraphs, `## ` headings, `- ` lists, tables and code. A block that starts with an HTML tag is left as it is. The list of headings beside the post makes itself.

Then place the post in `src/blog/blog.json`: one `lead`, three `beside` it and one or more `wide`. Posts that are not named there are listed under Older posts. `changes` holds the four small changes. Build as above; the feed at `/blog/feed.xml` is written too.

## URLs that must keep working

- `lumorahq.xyz` is the site's address, set by the `CNAME` file: keep that file. GitHub Pages sends `www.lumorahq.xyz` and `lumora-hq.github.io`, which the apps and their App Store listings link to, on to it.
- `/privacy.html` and `/support.html`: the App Store listings of Present and Live link to them.
- `/blog/feed.xml`: the blog's feed, which people's readers keep the address of.
- `/live/appcast.xml`: reserved for Lumora Live's update feed. `/live/` is also the Live page, so keep that file when it arrives.

## Where the pictures come from

The app screenshots are cropped from `docs/app-store-screenshots/` in the Present and Live repositories, and the TV screenshots are `docs/screenshots/` in the Watch repository. The Teach pictures are the app in the iPad simulator with sample notebooks, upright and on its side, and the output of its simulated room screen; the lighthouse in them is a frame of Watch's sample footage, CC0. The Display pictures are the Mac app's own pages on its sample church, drawn by `swift run LumoraDisplayPreview --snapshot` in the Display repository, and `harbor.jpg` in its simulation is the same lighthouse. The church stills are frames of Lumora Live's sample footage, all public domain or CC0; their sources are listed in Live's `SOURCES.md`. The blog's stained glass and water are drawn by scripts, the glass with the code of Display's simulation.
