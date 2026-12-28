# Logowright's site

The five pages at [mattblack.space/skills/logowright/](https://mattblack.space/skills/logowright/). The version it shows comes from `../.claude-plugin/plugin.json`; the words about the skill are in `src/data.js`, so change them there when the skill changes. The rounds it shows are real, from branding Logowright, Blobscape and Tinkerkit; Harbor is made up.

What it shares with the other skill sites (build, theme, menus, browser checks) is [site-kit](https://github.com/mtblck/site-kit), pinned to a commit in `package.json`.

```
npm install
npm run dev
npm run build     # lint, build and check, into dist/skills/logowright/
npm run verify    # the shared browser checks and this site's own, in verify.js; CHROME_PATH uses an installed Chrome
npm run fonts     # after changing a font package
```

A merge to `main` deploys it as its own Vercel project, with `site/` as the root directory. The portfolio at mattblack.space sends `/skills/logowright/` to that project, and the project's own address redirects there. On a preview deployment, open `/skills/logowright/`: its bare address goes to the live site.
