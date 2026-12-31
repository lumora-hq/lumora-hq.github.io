# Lumora website

The site at <https://lumorahq.xyz/>: the home page, a page each for Lumora Present, Lumora Live, Lumora Watch, Lumora Teach, Lumora Display and Lumora Comms, the blog, each app's changelog, Download, and the Privacy and Support pages the App Store listings point to.

It is plain HTML, one stylesheet and one small script, and one more of each on the six app pages for their simulations. Nothing is loaded from another site: no fonts, analytics or trackers.

| Path | What is there |
|---|---|
| `src/pages/` | One file per page. Its first line is a comment holding the page's `out` path, `title` and `description`. `"play": "teach"` (or `present`, `live`, `watch`, `display`, `comms`) names the simulation that `{{playground}}` puts on the page. |
| `src/blog/` | One Markdown file per blog post, and `blog.json`, which says what the blog's front page shows. See [Writing a post](#writing-a-post). |
| `src/releases/` | One Markdown file per release, in a folder for its app. See [Adding a release](#adding-a-release). |
| `src/partials/` | The head, nav and footer every page shares, and `stores.html`, the App Store and Google Play buttons on the Teach page. They are plain labels until Teach is in a store: then put a link to the store inside each one. |
| `src/site.json` | The links the pages use (GitHub, issues, Teach’s templates, the docs) and the copyright year. |
| `assets/site.css` | The stylesheet. Colours, radii and timings follow [lumora-hq/design](https://github.com/lumora-hq/design). |
| `assets/site.js` | The tours, the demos and the pointer light on cards. |
| `src/partials/playground.html`, `play-*.html` | The simulations on the six app pages: the frame they share, and one app each. |
| `assets/play.css`, `assets/play.js` | How the simulations look and work. What each one shows, step by step, is the `SHOWS` list in the script. |
| `assets/ink.js`, `assets/psalm.js` | Teach's pens, the page that writes itself at the top of its page, and the strokes of the notebook that it and the simulation use. |
| `assets/blog.css` | How the blog looks. |
| `assets/changelog.css` | How the changelogs look. What the app pages show of them is at the end of `site.css`. |
| `assets/img/` | Real screenshots of the apps and the sample footage's stills. |
| `assets/cards/` | What a link preview shows of a page without a picture of its own. Made in the docs repository, by `node tools/cards.mjs ../site/assets/cards`. |
| `sitemap.xml`, `robots.txt` | For search engines. Written by the build. |
| `tools/build.mjs` | Puts each page together and writes it at the repository root. |
| `tools/blog.mjs` | Makes the blog's front page, its posts and its RSS feed for `build.mjs`. |
| `tools/changelog.mjs` | Makes each app's list of releases, a page for each release and a feed, and what the app's own page shows of them. |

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

Add `src/blog/<address>.md`; the file's name is the post's address, `/blog/<address>/`. Its first line is a comment holding `title`, `summary`, `app` (`present`, `live`, `watch`, `teach`, `display`, `comms` or `project`), `date` and `cover`, a picture's path or `icons`. These may be added: `alt` for the cover, `position` for how it is cropped, `small` for a smaller copy, and `standfirst` for an opening line that differs from the summary.

Below it, leave an empty line between paragraphs, `## ` headings, `- ` lists, tables and code. A block that starts with an HTML tag is left as it is. The list of headings beside the post makes itself.

Then place the post in `src/blog/blog.json`: one `lead`, three `beside` it and one or more `wide`. Posts that are not named there are listed under Older posts. `changes` holds the four small changes. Build as above; the feed at `/blog/feed.xml` is written too.

## Adding a release

Add `src/releases/<app>/<version>.md`, such as `src/releases/live/0.2.0.md`, and build. The release gets a page at `/<app>/changelog/<version>/`. It also joins the app's list and feed, and the newest one is shown on the app's own page. Until an app has a release, its list says so and shows what the blog has about that app.

The file's first line is a comment holding `date`, `title` and `summary`. These may be added:

- `short`: one line for the list and the app's page.
- `channel`: `beta` for a beta. Without it the release is stable.
- `facts`: what stands beside the notes, as pairs, such as `[["Runs on", "macOS 15 or later"], ["Size", "44.2 MB"]]`.
- `download`, and `button` for its words if they are not "Download for Mac". Leave it out until anyone can fetch the file: one in a private repository is not found for everyone else.
- `sha256`: the file's name and its checksum. Shown only with a `download`.
- `picture`: `src`, `width`, `height` and `alt`.
- `security`: for a release that fixes a security problem. `affects` says which versions, such as `"between 0.3.0 and 0.6.1"`. `check` says how to see one's version, and `facts` holds more pairs, such as what could happen and what to do until the update. The list then names this release as the latest security update.

Below it go `## ` headings, paragraphs and `- ` lists. A list of changes has what changed in bold on the item's first line, and the rest below it:

```md
- **Noise cleanup**
  Takes steady noise and mains hum out of a channel.
  ![What the picture shows](/assets/img/picture.png 760 1552)
```

The picture is optional. Write for the people who run the service, not from the commit messages, and only about what is in the release.

## URLs that must keep working

- `lumorahq.xyz` is the site's address, set by the `CNAME` file: keep that file. GitHub Pages sends `www.lumorahq.xyz` and `lumora-hq.github.io`, which the apps and their App Store listings link to, on to it.
- `/privacy.html` and `/support.html`: the App Store listings of Present and Live link to them.
- `/blog/feed.xml`: the blog's feed, which people's readers keep the address of.
- `/<app>/changelog/<version>/` and `/<app>/changelog/feed.xml`: a release's page and an app's feed, which apps and people link to.
- `/live/appcast.xml`: reserved for Lumora Live's update feed. `/live/` is also the Live page, so keep that file when it arrives.

## Where the pictures come from

The app screenshots are cropped from `docs/app-store-screenshots/` in the Present and Live repositories, and the TV screenshots are `docs/screenshots/` in the Watch repository. The Teach pictures are captures of the app with the sample notebooks of its App Store pictures, on an iPad, an iPhone and a Mac, and of its simulated room screen. Most are the ones in `docs/app-store-screenshots/captures/` in the Teach repository; its README says how to take more. What the producer sends came from the app's own scripted link (`ScriptedPresentLink`), and `teach-booth.webp` is Present's Notebook Help window drawn by its snapshot test with the same pages. The yellow is `#ffd23c` and the cream `#fdfcf8`, as in the App Store pictures; for a reader whose device is in dark mode the panels are dark grey and the yellow is only in the words and the button (`--board…` in `site.css`). The Display pictures are the Mac app's own pages on its sample church, drawn by `swift run LumoraDisplayPreview --snapshot` in the Display repository, and `harbor.jpg` in its simulation is a frame of Watch's sample footage, CC0. The Comms pictures are the Mac app's own pages on the same sample church, drawn by `swift run LumoraCommsPreview --snapshot … --size 1280x800 --scale 2` in the Comms repository, with the sample church's bridge to another intercom left out because that has not been tried on real equipment, and the iPhone app in the simulator with `LUMORA_COMMS_SCENE=volunteer` and `-theme dark`. The church stills are frames of Lumora Live's sample footage, all public domain or CC0; their sources are listed in Live's `SOURCES.md`. The blog's stained glass and water are drawn by scripts, the glass with the code of Display's simulation.
