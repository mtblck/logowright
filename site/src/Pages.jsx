import { Home } from './Home.jsx'
import { Examples } from './Examples.jsx'
import { Kit } from './Kit.jsx'
import { How } from './How.jsx'
import { Guide } from './Guide.jsx'
import { Missing } from './Missing.jsx'

/** Each Logowright page's component, by its key in pages.json (and its body's data-page). '404' is the not-found page. */
export const PAGE_COMPONENTS = { home: Home, examples: Examples, kit: Kit, how: How, guide: Guide, 404: Missing }
