import { PageLinks } from 'site-kit'
import { Head, Shell } from './Shell.jsx'
import PAGES from './pages.json'

/** What an address the site doesn't have shows. */
export function Missing() {
  return (
    <Shell current="404">
      <Head
        level={1}
        kicker="404"
        title="No sheet at this address."
        lead="The page may have moved, or the link may be mistyped. These are the sheets in the set:"
      />
      <nav className="lw-toc" aria-label="Pages that are here">
        <PageLinks pages={PAGES} />
      </nav>
    </Shell>
  )
}
