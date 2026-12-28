/**
 * Words and pictures the Logowright pages share. The rounds are real: each is a
 * sheet the plugin drew while branding Logowright, Blobscape and Tinkerkit, with
 * what Matt said back. Harbor is the worked example that ships with the plugin.
 */
import PAGES from './pages.json' with { type: 'json' }
import plugin from '../../.claude-plugin/plugin.json'

/** The plugin's own version, so the site can't fall behind it. */
export const VERSION = plugin.version
export const REPO = 'https://github.com/mtblck/logowright'
export const KOFI = 'https://ko-fi.com/mtblck'
export const HARBOR_SOURCE = `${REPO}/tree/main/skills/logo/examples/harbor`

const IMG = '/skills/logowright/img'
export const HARBOR = '/skills/logowright/harbor'

export const pathOf = (key) => PAGES.find((p) => p.key === key).path

/** What each page is called in its sheet's title block. */
export const SHEET_TITLES = {
  home: 'General arrangement',
  examples: 'Examples, rounds to issue',
  kit: 'The kit, parts list',
  how: 'Method',
  guide: 'Usage guide',
  404: 'Not in this set',
}

export const INSTALL = '/plugin install logowright --marketplace mtblck/logowright'
export const PROMPT = 'Design a logo for Blobscape: small experiments with Gaussian splats.'
export const REPO_SETTINGS = `{
  "extraKnownMarketplaces": {
    "logowright": {
      "source": { "source": "github", "repo": "mtblck/logowright" },
      "autoUpdate": true
    }
  },
  "enabledPlugins": {
    "logowright@logowright": true
  }
}`

const pic = (name, w, h) => ({ src: `${IMG}/${name}.webp`, w, h })
/** A tall picture, with a small copy for the kit's 172 px tiles (the same picture at three times the tile's height). */
const tallPic = (name, w, h) => ({ ...pic(name, w, h), thumb: `${IMG}/${name}-thumb.webp` })
const harborPic = (name, w, h) => ({ src: `${HARBOR}/img/${name}.webp`, w, h })

/** Each brand: the brief, its rounds in order, then what shipped. */
export const BRANDS = [
  {
    key: 'logowright',
    name: 'Logowright',
    dial: 'Weirdness 2, 3, 4',
    brief: [
      ['Name', 'Logowright'],
      ['Does', 'Designs logos and whole brand kits from Claude Code'],
      ['Feels', 'Crafted, precise, friendly'],
      ['Avoid', 'Pen nibs, paint brushes, generic sparkles'],
    ],
    rounds: [
      {
        n: '1',
        title: 'Nine sketches, three weirdness levels',
        ...pic('lw-r1', 1200, 1164),
        said: '“Keep 1 and 7, redo the rest.” Then, after round 1b: “None really speak to me.”',
      },
      {
        n: '1c',
        title: 'Ships, sails and the north star',
        ...pic('lw-r1c', 1200, 1164),
        said: 'Matt’s new direction: “wright” as in shipwright. Sketch 1 read as a Christmas tree, so it was redrawn from his reference.',
      },
      {
        n: '3',
        title: 'The compass top as a W, five ways',
        ...pic('lw-r3', 1188, 857),
        said: 'His idea: drop the rings and legs, keep the hinge, let the strokes join into a W with the star below.',
      },
      {
        n: '4',
        title: 'The hinge, fixed small',
        ...pic('lw-r4', 1188, 857),
        said: 'Locked. The hinge’s ring was closed up so it holds at 16 px.',
      },
    ],
    final: { ...pic('lw-preview', 1200, 1031), caption: 'The kit: covers, app icon and favicon, light and dark' },
    extra: [{ ...pic('lw-og', 1200, 630), caption: 'Link preview' }],
  },
  {
    key: 'blobscape',
    name: 'Blobscape',
    dial: 'Weirdness 2, 3, 5',
    brief: [
      ['Name', 'blobscape, lowercase'],
      ['Does', 'Small experiments with Gaussian splats'],
      ['Feels', 'Playful, strange, crafted'],
      ['Lives', 'On the website first'],
    ],
    rounds: [
      {
        n: '1',
        title: 'Nine unrefined sketches',
        ...pic('bs-r1', 1200, 1164),
        said: 'Picked sketch 3, the bell-curve creature, with sketch 7’s wordmark.',
      },
      {
        n: '2',
        title: 'The bell-curve blob, five ways',
        ...pic('bs-r2', 1188, 857),
        said: '“Mark B, eyes only. But the blob is much too big beside the word.”',
      },
      {
        n: '3',
        title: 'Sized to the word',
        ...pic('bs-r3', 1200, 1146),
        said: 'Lockup 3: the mark at ascender height, its axis on the baseline, the splat o back in navy.',
      },
    ],
    final: { ...pic('bs-pick', 1200, 519), caption: 'The locked lockup, on paper and on night' },
    extra: [
      { ...pic('bs-g1', 1200, 1553), caption: 'Guidelines, page 1' },
      { ...pic('bs-xheader', 1200, 400), caption: 'X header' },
    ],
  },
  {
    key: 'tinkerkit',
    name: 'Tinkerkit',
    dial: 'Pixel grid, 16 × 16',
    brief: [
      ['Name', 'Tinkerkit'],
      ['Does', 'Build pixel games in your browser'],
      ['Feels', 'Handmade, nerdy, warm'],
      ['Type', 'Silkscreen Bold, the site’s own face'],
    ],
    rounds: [
      {
        n: '1',
        title: 'Three concepts on a 16 × 16 grid',
        ...pic('tk-r1', 1200, 745),
        said: 'Play gear, tile T and pixel spanner, each shown at 32 and 16 px beside the lockups.',
      },
    ],
    final: { ...pic('tk-g1', 1200, 1553), caption: 'Guidelines, page 1' },
    extra: [{ ...pic('tk-check', 1200, 1533), caption: 'The check sheet' }],
  },
  {
    key: 'harbor',
    name: 'Harbor',
    dial: 'Weirdness 2',
    brief: [
      ['Name', 'Harbor'],
      ['Does', 'Keeps the links, notes and files you save in one place'],
      ['Feels', 'Calm, trustworthy, warm'],
      ['Avoid', 'Bookmarks, anchors, clouds, folders'],
    ],
    rounds: [],
    final: { ...harborPic('guidelines-1', 1224, 1584), caption: 'Guidelines, page 1' },
    extra: [
      { ...harborPic('card-front', 1008, 576), caption: 'Business card' },
      { ...harborPic('slide-1', 1280, 720), caption: 'Slides' },
    ],
  },
]

/** What ends up in the kit. Every picture is a real file from Harbor's kit, the worked example. */
export const KIT = [
  { key: 'logos', title: 'Logos', files: 'svg/ png/ pdf/', text: 'Mark, wordmark, horizontal and stacked lockups, each in color, dark, black and white.', alt: 'The Harbor horizontal lockup, a navy arch with an orange beacon beside the word Harbor, on sand and reversed on deep navy.', ...pic('hb-logos', 1200, 960) },
  { key: 'icons', title: 'Icons', files: 'icons/', text: 'favicon.ico and .svg, Apple touch icon, PWA and maskable icons, iOS AppIcon set, Android mipmaps, a manifest and the head tags.', alt: 'Harbor’s app icon: the sand arch and orange beacon on a deep navy tile.', ...pic('hb-app', 1024, 1024) },
  { key: 'guidelines', title: 'Guidelines', files: 'brand-guidelines.pdf', text: 'Six Letter pages: the logo, clear space, misuse, type, color with contrast, and the templates.', alt: 'Page 2 of Harbor’s brand guidelines, logo rules: construction grid, minimum sizes, one color, misuse and app icons.', ...tallPic('hb-g2', 1200, 1553) },
  { key: 'palette', title: 'Web palette', files: 'web/', text: 'OKLCH scales with light and dark roles, as palette.css, a Tailwind v4 theme and tokens.json.', alt: 'Harbor’s web palette: color scales, a sample page in light and dark, the role table and the contrast checks.', ...tallPic('hb-palette', 1160, 2794) },
  { key: 'email', title: 'Email signature', files: 'templates/email/', text: 'HTML that survives Gmail and Outlook, plus a plain text version.', alt: 'Harbor’s email signature in a light and a dark mail window: avatar mark, name, role, email, phone and site.', ...pic('hb-email', 1200, 352) },
  { key: 'card', title: 'Business card', files: 'templates/business-card/', text: 'US 3.5 × 2 in, front and back, bleed included: send it to the printer as is.', alt: 'Harbor’s business card: the lockup on navy for the front, name and contact details on sand for the back.', ...pic('hb-card', 1200, 420) },
  { key: 'slides', title: 'Slides', files: 'templates/slides/', text: 'An editable .pptx with six slide masters that opens in PowerPoint, Keynote and Google Slides.', alt: 'Harbor’s title slide: Everything you saved, safe in one place, on deep navy.', ...pic('hb-slide', 1200, 675) },
  { key: 'social', title: 'Social posts', files: 'templates/social/', text: 'Square and portrait posts, a story and an X header, each with a blank twin.', alt: 'A square Harbor post: Everything you saved, safe in one place, on deep navy with an orange rule.', ...pic('hb-post', 1080, 1080) },
  { key: 'check', title: 'Check sheet', files: 'check.png', text: 'The mark at 16 and 32 px, in light and dark tabs, in one color and under Android’s mask.', alt: 'Harbor’s check sheet: the mark at 16 and 32 px in light and dark browser tabs, in one color and under icon masks.', ...tallPic('hb-check', 1200, 1639) },
]

/** Harbor's real exported files, to open or download. */
export const HARBOR_FILES = [
  { href: `${HARBOR}/files/harbor-brand-guidelines.pdf`, label: 'Brand guidelines', kind: 'PDF, 1 MB' },
  { href: `${HARBOR}/files/harbor-business-card.pdf`, label: 'Business card', kind: 'Print PDF' },
  { href: `${HARBOR}/files/harbor-slides.pptx`, label: 'Slides', kind: '.pptx' },
  { href: `${HARBOR}/files/harbor-email-signature.html`, label: 'Email signature', kind: 'HTML' },
  { href: `${HARBOR}/files/harbor-palette.css`, label: 'palette.css', kind: 'CSS' },
  { href: `${HARBOR}/files/harbor-palette.tailwind.css`, label: 'Tailwind theme', kind: 'CSS' },
  { href: `${HARBOR}/files/harbor-tokens.json`, label: 'tokens.json', kind: 'JSON' },
]

export const TREE = `harbor-brand-kit/
  README.md               which file is for what
  LICENSE                 the brand's own: all rights reserved
  TRADEMARKS.md           how others may use the name and logo
  brand-guidelines.pdf    six Letter pages
  svg/  png/  pdf/        every logo version
  icons/                  favicons, app icons, manifest
  social/                 link preview, avatar
  web/                    palette.css, tokens.json
  portfolio/              covers, icon, alt text
  templates/
    email/                signature.html, .txt
    business-card/        print PDF with bleed
    slides/               harbor-slides.pptx
    social/               posts, story, header`

export const STEPS = [
  { title: 'Brief', text: 'A few lines, read from the project if there is one. The last line matters most: the category’s clichés, so the logo can avoid them.' },
  { title: 'Direction', text: 'Five quick questions with defaults: three feeling words, four either-ors, references, where it lives, and how weird to go, from 1 to 5.' },
  { title: 'Rounds', text: 'Nine sketches on a 3 × 3 grid: symbols, lettermarks and wordmarks across three weirdness levels. You keep some, redo the rest, and it draws again.' },
  { title: 'Type by eye', text: 'The name set in dozens of real Google Fonts at matched cap height, chosen by eye on a specimen sheet.' },
  { title: 'Drawn as code', text: 'The mark is a few shapes on a grid, written as a script, never an image traced into vectors. Crisp at 16 px, exact in one color, easy to change by editing numbers.' },
  { title: 'Checked small, then exported', text: 'It reads its own check sheet before calling anything finished, fixes what fails, and exports only the parts you asked for. The logo files and the license always ship.' },
]

export const DIAL = [
  ['1', 'Quiet', 'Geometric and plain'],
  ['2', 'Considered', 'One clever turn'],
  ['3', 'Characterful', 'A character or a pun'],
  ['4', 'Odd', 'The object enters the word'],
  ['5', 'Weird', 'An X that is a Y'],
]

export const NOTES = [
  { title: 'SVG by hand, not image models', text: 'A generated picture traced into vectors gives hundreds of wobbly nodes that fall apart at favicon size. A logo is a few shapes with numbers someone chose, so Claude writes those numbers directly.' },
  { title: 'Small first', text: 'The mark has to survive 16 px, one color and a dark tab before it’s allowed to be pretty at 512.' },
  { title: 'Type chosen by eye', text: 'About 130 free Google Fonts in nineteen voices. A face’s reputation says little about how it sets one particular word.' },
  { title: 'Templates with their rules', text: 'Bleed for print, what email clients strip, safe zones for stories, minimum type sizes for slides. The rules ship with the skill.' },
]

/** The usage guide: each section is paragraphs ('p') and copyable code ('code'). */
export const GUIDE = [
  {
    key: 'install',
    title: 'Install',
    body: [
      ['p', 'One command in any Claude Code session (2.1.275 or later). On older versions, run /plugin marketplace add mtblck/logowright first, then /plugin install logowright@logowright.'],
      ['code', INSTALL],
      ['p', 'Or commit this as .claude/settings.json (or merge it into yours), so everyone who opens the repo gets the plugin, including cloud sessions on claude.ai/code and the Claude GitHub Action.'],
      ['code', REPO_SETTINGS],
    ],
  },
  {
    key: 'ask',
    title: 'Ask for a logo',
    body: [
      ['p', 'Name the thing and say what it does in a line. Inside a repo, it reads the README and the site for the rest. For a logo that already exists, the icons skill makes just the favicons and app icons.'],
      ['code', PROMPT],
    ],
  },
  {
    key: 'rounds',
    title: 'Steer the rounds',
    body: [['p', 'Each round is one sheet with numbered sketches. Answer in plain words: “keep 1 and 7, redo the rest”, “3 but less tall”, “none of these, think ships”. A reference picture works too.']],
  },
  {
    key: 'weird',
    title: 'Turn the weirdness',
    body: [['p', 'Weirdness runs 1 to 5. Without a level, round 1 spreads across 2, 3 and 4. At 5 the idea itself is strange (an X that is a Y), never just decoration, and every level still has to read at 16 px.']],
  },
  {
    key: 'exports',
    title: 'Choose what to export',
    body: [['p', 'Before exporting it asks which parts you want. Skip the slides or the business card and they aren’t made. The logos, the LICENSE and TRADEMARKS.md always are.']],
  },
  {
    key: 'later',
    title: 'Change it later',
    body: [['p', 'Everything lives in brand/ with the draw script that made it. Ask for a tweak (round the corners, thicken the hinge) and it edits the numbers and exports again.']],
  },
  {
    key: 'needs',
    title: 'What it needs',
    body: [['p', 'Node 18 or later, and network access to Google Fonts and npm. PNGs and PDFs use Playwright’s Chromium when it’s there; without it you still get the SVGs. It doesn’t check trademarks or give legal advice.']],
  },
]

export const DOCS = [
  { label: 'Read me', href: `${REPO}#readme` },
  { label: 'Logo craft rules', href: `${REPO}/blob/main/skills/logo/references/craft.md` },
  { label: 'Template rules', href: `${REPO}/blob/main/skills/logo/references/templates.md` },
  { label: 'Harbor’s draw script', href: HARBOR_SOURCE },
  { label: 'Changelog', href: `${REPO}/blob/main/CHANGELOG.md` },
]
