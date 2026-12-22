import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent, MouseEvent as ReactMouseEvent, ReactNode } from 'react'
import './App.css'
import { icons } from './icons'
import {
  blogImages,
  blogNav,
  blogPostsFull,
  blogTags,
  clientPosts,
} from './pages'
import type { BlogCard } from './pages'
import {
  availabilityOptions,
  cityList,
  genderToCategory,
  profilesById,
  profilesByHref,
  tagToCategory,
  blogPosts,
  bookingTips,
  browseColumns,
  categoryOptions,
  distanceOptions,
  footerCities,
  footerNav,
  friends,
  genderOptions,
  interviews,
  photoFor,
  profiles,
  supportColumns,
  testimonials,
} from './data'
import type { Profile } from './data'

/* ------------------------------------------------------------------ */
/* External login handoff — the lead's auth service lives here.         */
/* Change this one constant when the domain or path moves.             */
/* ------------------------------------------------------------------ */
const LOGIN_URL = 'https://tryps.duckdns.org/log_in'

/* ------------------------------------------------------------------ */
/* Routing                                                             */
/* ------------------------------------------------------------------ */
type Route = {
  page:
    | 'home' | 'search' | 'profile'
    | 'blog' | 'blog-post' | 'client-guide' | 'sex-work-faq' | 'faq' | 'beginnings' | 'locations' | 'memberships' | 'kb' | 'social' | 'legal' | 'sign-up' | 'report' | 'message'
  legalSlug?: string
  signupType?: 'client' | 'provider'
  profileId?: number
  profileHref?: string
  reportProfileId?: string
  reportType?: string
  messageProfileHref?: string
  category?: string
  pageNumber?: number
  city?: string
  slug?: string
}

function routeFromPath(path: string): Route {
  // Strip query string for path matching, then parse ?page=N
  const [pathname, query = ''] = path.split('?')
  const params = new URLSearchParams(query)
  const pageNumber = Number(params.get('page')) || undefined
  const profileMatch = pathname.match(/^\/profile\/(\d+)/)
  if (profileMatch) return { page: 'profile', profileId: Number(profileMatch[1]) }
  const messageMatch = pathname.match(/^(\/(?:escort|online|massage|bdsm|duo)\/[^/?#]+)\/message\/?$/i)
  if (messageMatch) return { page: 'message', messageProfileHref: messageMatch[1] }
  const slugMatch = pathname.match(/^\/(escort|online|massage|bdsm|duo)\/[^/?#]+/i)
  if (slugMatch) return { page: 'profile', profileHref: pathname }
  if (pathname.startsWith('/blog/client-resources')) return { page: 'client-guide' }
  const blogPostMatch = pathname.match(/^\/blog\/([a-z0-9-]+)\/?$/i)
  if (blogPostMatch) return { page: 'blog-post', slug: blogPostMatch[1] }
  if (pathname.startsWith('/blog')) return { page: 'blog' }
  if (pathname.startsWith('/reports/new') || pathname.startsWith('/reports')) {
    return {
      page: 'report',
      reportProfileId: params.get('profile_id') || undefined,
      reportType: params.get('type') || undefined,
    }
  }
  if (pathname.startsWith('/sex-work-faq')) return { page: 'sex-work-faq' }
  if (pathname.startsWith('/faq')) return { page: 'faq' }
  if (pathname.startsWith('/en-gb')) return { page: 'kb' }
  if (pathname.startsWith('/social')) return { page: 'social' }
  if (pathname === '/sign_up' || pathname === '/sign-up' || pathname.startsWith('/sign_up') || pathname.startsWith('/sign-up')) {
    const t = params.get('type')
    const signupType: 'client' | 'provider' | undefined = t === 'client' || t === 'provider' ? t : undefined
    return { page: 'sign-up', signupType }
  }
  if (pathname === '/terms' || pathname.startsWith('/terms')) return { page: 'legal', legalSlug: 'terms' }
  if (pathname === '/privacy' || pathname.startsWith('/privacy')) return { page: 'legal', legalSlug: 'privacy' }
  if (pathname === '/advertising-policy' || pathname.startsWith('/advertising-policy')) return { page: 'legal', legalSlug: 'advertising-policy' }
  if (pathname === '/code-of-conduct' || pathname.startsWith('/code-of-conduct')) return { page: 'legal', legalSlug: 'code-of-conduct' }
  if (pathname === '/legal-notices' || pathname.startsWith('/legal-notices')) return { page: 'legal', legalSlug: 'legal-notices' }
  if (pathname === '/anti-exploitation' || pathname.startsWith('/anti-exploitation')) return { page: 'legal', legalSlug: 'anti-exploitation' }
  if (pathname.startsWith('/about/beginnings') || pathname === '/about' || pathname.startsWith('/about/')) return { page: 'beginnings' }
  if (pathname.startsWith('/locations')) return { page: 'locations' }
  if (pathname.startsWith('/memberships')) return { page: 'memberships' }
  const searchMatch = pathname.match(/^\/search\/([a-z0-9-]+)/)
  if (searchMatch) return { page: 'search', category: searchMatch[1], pageNumber }
  if (pathname.startsWith('/search')) return { page: 'search', pageNumber }
  if (pathname.startsWith('/escorts')) return { page: 'search', category: 'all-escorts', pageNumber }
  // Country/state/city listing — tryst-style URL like /us/escorts/new-york/manhattan.
  // We treat it as /search prefilled with the city name (last path segment humanized).
  const geoMatch = pathname.match(/^\/[a-z]{2}\/escorts(?:\/[^/?#]+){1,2}\/([^/?#]+)/i)
  if (geoMatch) {
    const slug = geoMatch[1]
    const city = slug.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
    return { page: 'search', city, pageNumber }
  }
  return { page: 'home' }
}

/* ------------------------------------------------------------------ */
/* Filters                                                             */
/* ------------------------------------------------------------------ */
type Filters = {
  city: string
  distance: string
  gender: string
  genders: string[]
  category: string
  availability: string
  sort: string
  travelling: boolean
  label: string
  genderPicked: boolean
}

const emptyFilters: Filters = {
  city: '',
  distance: 'within 30mi',
  gender: 'Female',
  genders: [],
  genderPicked: false,
  category: 'Any',
  availability: 'Any time',
  sort: 'Recommended',
  travelling: false,
  label: '',
}

/* active filter count, as in the search bar counter */
function activeFilterCount(filters: Filters) {
  let n = 0
  if (filters.city.trim()) n += 1
  if (filters.distance !== emptyFilters.distance) n += 1
  n += filters.genders.length
  if (filters.category !== 'Any') n += 1
  if (filters.availability !== 'Any time') n += 1
  if (filters.sort !== 'Recommended') n += 1
  if (filters.travelling) n += 1
  return n
}

function priceValue(price: string) {
  const parsed = Number(price.replace(/[^0-9.]/g, ''))
  return Number.isFinite(parsed) && price ? parsed : Number.POSITIVE_INFINITY
}

const GENDER_TO_PROFILE: Record<string, string[]> = {
  Female: ['Woman'],
  Male: ['Man'],
  'Non-binary': ['Non-binary'],
  'Trans Only': ['Trans Woman', 'Trans Man'],
}

function applyFilters(filters: Filters, source: Profile[]): Profile[] {
  const city = filters.city.trim().toLowerCase()
  const allowedGenders = new Set(
    filters.genders.flatMap(g => GENDER_TO_PROFILE[g] ?? []),
  )
  let list = source.filter(profile => {
    if (city && city !== 'anywhere' && !profile.city.toLowerCase().includes(city)) return false
    if (filters.category !== 'Any' && profile.category !== filters.category) return false
    if (filters.availability !== 'Any time' && profile.availability !== filters.availability) return false
    if (filters.travelling && !profile.travel) return false
    if (allowedGenders.size > 0 && profile.gender && !allowedGenders.has(profile.gender)) return false
    return true
  })
  if (filters.sort === 'Recently active') list = [...list].reverse()
  if (filters.sort === 'Price: low to high') list = [...list].sort((a, b) => priceValue(a.price) - priceValue(b.price))
  if (filters.sort === 'Price: high to low') list = [...list].sort((a, b) => priceValue(b.price) - priceValue(a.price))
  return list
}

/* ------------------------------------------------------------------ */
/* Header (node 1:1963)                                                */
/* ------------------------------------------------------------------ */
function Header({ go, minimal = false }: { go: (path: string) => void; minimal?: boolean }) {
  if (minimal) {
    return (
      <header className="header header--minimal">
        <div className="header__inner">
          <a className="header__logo" href="/" aria-label="Tryst.link" onClick={nav(go, '/')}>
            <img src={icons.logo} width={109.962} height={36.6613} alt="Tryst.link" />
          </a>
        </div>
      </header>
    )
  }
  return (
    <header className="header">
      <div className="header__inner">
        <a className="header__logo" href="/" aria-label="Tryst.link" onClick={nav(go, '/')}>
          <img src={icons.logo} width={109.962} height={36.6613} alt="Tryst.link" />
        </a>
        <a className="header__search" href="/search" onClick={nav(go, '/search')}>
          <img src={icons.navSearch} width={14} height={14} alt="" />
          Search
        </a>
        <div className="header__account">
          {/* Login va al dominio externo que mantiene el lead. Sign up queda interno. */}
          <a href={LOGIN_URL}>Log in</a>
          <span>or</span>
          <a href="/sign_up" onClick={nav(go, '/sign_up')}>Sign up</a>
        </div>
      </div>
    </header>
  )
}

function nav(go: (path: string) => void, path: string) {
  return (event: { preventDefault: () => void }) => {
    event.preventDefault()
    go(path)
  }
}

/* ------------------------------------------------------------------ */
/* Hero (node 1:6)                                                     */
/* ------------------------------------------------------------------ */
function Hero() {
  return (
    <section className="hero">
      <div className="hero__inner wrap-1320">
        <div className="hero__art">
          <picture className="illustration-home">
            <source
              media="(max-width: 991px)"
              srcSet="https://discovery.tryst.a4cdn.org/packs/static/images/header-home-ede16cd14adde4a3751f.webp"
              type="image/webp"
            />
            <source
              media="(min-width: 992px)"
              srcSet="https://discovery.tryst.a4cdn.org/packs/static/images/header-home-wide-08715471cf8f38a7c841.webp"
              type="image/webp"
            />
            <img
              srcSet="https://discovery.tryst.a4cdn.org/packs/static/images/header-home-2f778655f10c762ef8d0.png 1008w, https://discovery.tryst.a4cdn.org/packs/static/images/header-home-wide-f14338ba30cb2c21f2f5.png 2280w"
              sizes="(max-width: 991px) 1008px, 2280px"
              src="https://discovery.tryst.a4cdn.org/packs/static/images/header-home-2f778655f10c762ef8d0.png"
              alt="Illustration of various sex workers embracing"
              className="w-100"
              fetchPriority="high"
            />
          </picture>
        </div>
        <div className="hero__copy">
          <h1>Home of the independent escort</h1>
          <div className="hero__sub">
            <p>Listing thousands of independent adult entertainers. Escorts, BDSM, kink, video, massage and much more.</p>
          </div>
        </div>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* Search bar (node 1:1829)                                            */
/* ------------------------------------------------------------------ */
function SearchBar({
  filters,
  onChange,
  onSubmit,
}: {
  filters: Filters
  onChange: (next: Partial<Filters>) => void
  onSubmit: () => void
}) {
  const [open, setOpen] = useState(false)
  const [citySuggestOpen, setCitySuggestOpen] = useState(false)
  const [recentCities, setRecentCities] = useState<string[]>(() => {
    if (typeof window === 'undefined') return []
    try { return JSON.parse(localStorage.getItem('recentCities') || '[]') } catch { return [] }
  })
  const active = activeFilterCount(filters)
  const citySuggestions = useMemo(() => {
    const q = filters.city.trim().toLowerCase()
    if (!q) return []
    return cityList.filter(c => c.toLowerCase().startsWith(q)).slice(0, 5)
  }, [filters.city])
  const pickCity = (city: string) => {
    onChange({ city })
    setCitySuggestOpen(false)
    if (city && city !== 'Anywhere') {
      const next = [city, ...recentCities.filter(c => c !== city)].slice(0, 5)
      setRecentCities(next)
      try { localStorage.setItem('recentCities', JSON.stringify(next)) } catch { /* ignore */ }
    }
  }

  return (
    <>
      <section className="searchbar" aria-label="Search profiles">
        <div className="wrap-1320">
          <form
            className="searchbar__form"
            onSubmit={(event: FormEvent) => {
              event.preventDefault()
              onSubmit()
            }}
          >
            <div className="searchbar__row">
              <div className="searchbar__place">
                <img className="searchbar__pin" src={icons.pin} width={24} height={27.4219} alt="" />
                <input
                  className="searchbar__input"
                  type="text"
                  placeholder="A city or postcode"
                  aria-label="A city or postcode"
                  value={filters.city}
                  onChange={event => onChange({ city: event.target.value })}
                  onFocus={() => setCitySuggestOpen(true)}
                  onBlur={() => setTimeout(() => setCitySuggestOpen(false), 150)}
                />
                {filters.city && (
                  <button
                    type="button"
                    className="searchbar__clear-city"
                    onClick={() => onChange({ city: '' })}
                    aria-label="Clear city"
                  >×</button>
                )}
                {citySuggestOpen && filters.city && citySuggestions.length > 0 && (
                  <ul className="searchbar__suggestions">
                    {citySuggestions.map((city, i) => (
                      <li
                        key={city}
                        className={i === 0 ? 'searchbar__suggestions-item--first' : undefined}
                        onMouseDown={() => pickCity(city)}
                      >
                        {city}
                      </li>
                    ))}
                    <li onMouseDown={() => pickCity('Anywhere')}>Anywhere</li>
                  </ul>
                )}
                {citySuggestOpen && !filters.city && (
                  <ul className="searchbar__suggestions searchbar__suggestions--recent">
                    {recentCities.length > 0 && (
                      <li className="searchbar__suggestions-header">Recent locations</li>
                    )}
                    {recentCities.map(city => (
                      <li key={city} onMouseDown={() => pickCity(city)}>{city}</li>
                    ))}
                    <li onMouseDown={() => pickCity('Anywhere')}>Anywhere</li>
                  </ul>
                )}
                <span className="searchbar__divider" />
                <select
                  className="searchbar__distance"
                  aria-label="Distance"
                  value={filters.distance}
                  onChange={event => onChange({ distance: event.target.value })}
                >
                  {distanceOptions.map(option => (
                    <option key={option}>{option}</option>
                  ))}
                </select>
              </div>

              <div className="searchbar__genders" role="group" aria-label="Gender">
                {genderOptions.map(option => (
                  <div key={option} className="inline-checkbutton">
                    <input
                      className="inline-checkbutton__input"
                      id={`gender-${option.toLowerCase().replace(/[- ]/g, '_')}`}
                      type="checkbox"
                      value={option}
                      checked={filters.genders.includes(option)}
                      onChange={() => {
                        const next = filters.genders.includes(option)
                          ? filters.genders.filter(g => g !== option)
                          : [...filters.genders, option]
                        onChange({ genders: next, gender: next[0] || 'Female', genderPicked: next.length > 0, label: '' })
                      }}
                    />
                    <label className="inline-checkbutton__label" htmlFor={`gender-${option.toLowerCase().replace(/[- ]/g, '_')}`}>
                      {option}
                    </label>
                  </div>
                ))}
              </div>

              <button className="searchbar__submit" type="submit">
                <img src={icons.search} width={22} height={22} alt="" />
                Search
              </button>
            </div>
          </form>

          {filters.genders.length > 0 && (
            <ol className="search-tags__taglist">
              <li className="search-tags__clear">
                <button
                  className="btn btn-mini-text"
                  type="button"
                  onClick={() => onChange({ genders: [], gender: 'Female', genderPicked: false })}
                >
                  <svg width="16" height="16" viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg" className="icon-inline me-2" role="presentation" focusable="false" tabIndex={-1}><path fillRule="evenodd" clipRule="evenodd" d="M16 32c8.837 0 16-7.163 16-16S24.837 0 16 0 0 7.163 0 16s7.163 16 16 16zm7.745-11.648a2.398 2.398 0 01-3.392 3.392l-4.406-4.406-4.407 4.407a2.398 2.398 0 11-3.391-3.392l4.407-4.407-4.407-4.407a2.398 2.398 0 113.391-3.391l4.407 4.407 4.406-4.406a2.398 2.398 0 113.392 3.391l-4.406 4.406 4.406 4.406z" fill="currentColor" /></svg>
                  {' '}CLEAR ALL
                </button>
              </li>
              {filters.genders.map(g => (
                <li key={g} className="search-tags__tag">
                  <button
                    className="btn btn-mini-text btn-tag"
                    type="button"
                    aria-label={`Remove filter ${g}`}
                    onClick={() => {
                      const next = filters.genders.filter(x => x !== g)
                      onChange({ genders: next, gender: next[0] || 'Female', genderPicked: next.length > 0 })
                    }}
                  >
                    <span aria-hidden="true">{g}</span>
                    <svg width="16" height="16" viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg" className="icon-inline ms-2" aria-hidden="true" role="presentation" focusable="false" tabIndex={-1}><path fillRule="evenodd" clipRule="evenodd" d="M16 32c8.837 0 16-7.163 16-16S24.837 0 16 0 0 7.163 0 16s7.163 16 16 16zm7.745-11.648a2.398 2.398 0 01-3.392 3.392l-4.406-4.406-4.407 4.407a2.398 2.398 0 11-3.391-3.392l4.407-4.407-4.407-4.407a2.398 2.398 0 113.391-3.391l4.407 4.407 4.406-4.406a2.398 2.398 0 113.392 3.391l-4.406 4.406 4.406 4.406z" fill="currentColor" /></svg>
                  </button>
                </li>
              ))}
            </ol>
          )}

          <div className="searchbar__more">
            <button type="button" className="more-filters" aria-expanded={open} onClick={() => setOpen(value => !value)}>
              <img src={icons.filters} width={14.93} height={14} alt="" />
              More filters
              {active > 0 && (
                <span className="more-filters__count">
                  {active}
                  <span className="sr-only"> active filters</span>
                </span>
              )}
            </button>
          </div>
        </div>
      </section>

      {open && (
        <MoreFiltersPanel
          filters={filters}
          onChange={onChange}
          onSubmit={onSubmit}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  )
}

/* Collapsible row inside the mobile modal. On desktop it falls back to an
   expanded block so the panel still works as a plain filter sheet. */
function FilterRow({ label, chosen, children }: {
  label: string
  chosen: string
  children: React.ReactNode
}) {
  const [expanded, setExpanded] = useState(false)
  return (
    <div className={`search-filters__filter${expanded ? ' is-open' : ''}`}>
      <h4 className="search-filter__label">
        <button
          type="button"
          className="search-filter__trigger"
          aria-expanded={expanded}
          onClick={() => setExpanded(v => !v)}
        >
          <span className="search-filter__name">{label}</span>
          <span className="search-filter__chosen">{chosen}</span>
        </button>
      </h4>
      {expanded && <div className="search-filter__content">{children}</div>}
    </div>
  )
}

function MoreFiltersPanel({ filters, onChange, onSubmit, onClose }: {
  filters: Filters
  onChange: (next: Partial<Filters>) => void
  onSubmit: () => void
  onClose: () => void
}) {
  const toggleGender = (g: string) => {
    const next = filters.genders.includes(g)
      ? filters.genders.filter(x => x !== g)
      : [...filters.genders, g]
    onChange({ genders: next, gender: next[0] || 'Female', genderPicked: next.length > 0 })
  }
  const genderChosen = filters.genders.length > 0 ? filters.genders.join(', ') : 'Any'
  const categoryChosen = filters.category !== 'Any' ? filters.category : 'Any'
  const availChosen = filters.availability !== 'Any time' ? filters.availability : 'Any'
  return (
    <div className="filters-panel filters-panel--modal" role="dialog" aria-modal="true" aria-label="Find escorts">
      <div className="filters-panel__header">
        <h2 className="filters-panel__title">Find escorts</h2>
        <button type="button" className="filters-panel__close" aria-label="Close filters" onClick={onClose}>×</button>
      </div>
      <div className="filters-panel__inner">
        <div className="filters-panel__location">
          <div className="filters-panel__location-input">
            <img className="searchbar__pin" src={icons.pin} width={20} height={23} alt="" />
            <input
              type="search"
              placeholder="A city or postcode"
              value={filters.city}
              onChange={e => onChange({ city: e.target.value })}
            />
          </div>
          <select
            className="filters-panel__distance"
            value={filters.distance}
            onChange={e => onChange({ distance: e.target.value })}
          >
            {distanceOptions.map(option => <option key={option}>{option}</option>)}
          </select>
        </div>
        <FilterRow label="Gender" chosen={genderChosen}>
          <div className="search-filter__checkbox-fields">
            {genderOptions.map(option => (
              <label key={option} className="inline-checkbutton is-grid">
                <input
                  className="inline-checkbutton__input"
                  type="checkbox"
                  checked={filters.genders.includes(option)}
                  onChange={() => toggleGender(option)}
                />
                <span className="inline-checkbutton__label">{option}</span>
              </label>
            ))}
          </div>
        </FilterRow>
        <FilterRow label="Keywords" chosen="Any">
          <input
            className="form-control"
            type="search"
            placeholder="Keywords, name, social handles, etc"
          />
        </FilterRow>
        <FilterRow label="Service Type" chosen={categoryChosen}>
          <div className="search-filter__checkbox-fields">
            {categoryOptions.filter(c => c !== 'Any').map(option => (
              <label key={option} className="inline-checkbutton is-grid">
                <input
                  className="inline-checkbutton__input"
                  type="checkbox"
                  checked={filters.category === option}
                  onChange={() => onChange({ category: filters.category === option ? 'Any' : option })}
                />
                <span className="inline-checkbutton__label">{option}</span>
              </label>
            ))}
          </div>
        </FilterRow>
        <FilterRow label="Caters to" chosen="Any">
          <div className="search-filter__checkbox-fields">
            {['Men', 'Women', 'Non-binary', 'Couples'].map(l => (
              <label key={l} className="inline-checkbutton is-grid">
                <input className="inline-checkbutton__input" type="checkbox" disabled />
                <span className="inline-checkbutton__label">{l}</span>
              </label>
            ))}
          </div>
        </FilterRow>
        <FilterRow label="Hourly rate" chosen="Any">
          <p className="search-filter__note">Range filter — coming soon</p>
        </FilterRow>
        <FilterRow label="Availability" chosen={availChosen}>
          <select value={filters.availability} onChange={e => onChange({ availability: e.target.value })}>
            {availabilityOptions.map(option => <option key={option}>{option}</option>)}
          </select>
        </FilterRow>
        <FilterRow label="Age" chosen="18+">
          <div className="search-filter__checkbox-fields">
            {['18-19', '20s', '30s', '40s', '50s', '60+'].map(l => (
              <label key={l} className="inline-checkbutton is-grid">
                <input className="inline-checkbutton__input" type="checkbox" disabled />
                <span className="inline-checkbutton__label">{l}</span>
              </label>
            ))}
          </div>
        </FilterRow>
        <FilterRow label="Ethnicity" chosen="Any">
          <div className="search-filter__checkbox-fields">
            {['Asian', 'Black', 'White', 'Hispanic', 'Indian', 'Latinx', 'Middle Eastern', 'Native / Indigenous', 'Pacific Islander', 'Other'].map(l => (
              <label key={l} className="inline-checkbutton is-grid">
                <input className="inline-checkbutton__input" type="checkbox" disabled />
                <span className="inline-checkbutton__label">{l}</span>
              </label>
            ))}
          </div>
        </FilterRow>
        <FilterRow label="Body Type" chosen="Any">
          <div className="search-filter__checkbox-fields">
            {['Average', 'BBW', 'Curvy', 'Muscular', 'Petite', 'Pregnant', 'Slim', 'Toned'].map(l => (
              <label key={l} className="inline-checkbutton is-grid">
                <input className="inline-checkbutton__input" type="checkbox" disabled />
                <span className="inline-checkbutton__label">{l}</span>
              </label>
            ))}
          </div>
        </FilterRow>
        <FilterRow label="Breast Size" chosen="Any">
          <div className="search-filter__checkbox-fields">
            {['Small', 'Medium', 'Large', 'Extra Large'].map(l => (
              <label key={l} className="inline-checkbutton is-grid">
                <input className="inline-checkbutton__input" type="checkbox" disabled />
                <span className="inline-checkbutton__label">{l}</span>
              </label>
            ))}
          </div>
        </FilterRow>
        <FilterRow label="Height" chosen="Any">
          <div className="search-filter__checkbox-fields">
            {["<4'3\"", "~4'5\"", "~4'9\"", "~5'1\"", "~5'5\"", "~5'8\"", "~6'1\"", "~6'5\"", "~6'7\"", ">6'10\""].map(l => (
              <label key={l} className="inline-checkbutton is-grid">
                <input className="inline-checkbutton__input" type="checkbox" disabled />
                <span className="inline-checkbutton__label">{l}</span>
              </label>
            ))}
          </div>
        </FilterRow>
        <FilterRow label="Hair Colour" chosen="Any">
          <div className="search-filter__checkbox-fields">
            {['Brunette', 'Black', 'Blonde', 'Red', 'Auburn', 'Strawberry Blonde', 'Neon', 'Silver'].map(l => (
              <label key={l} className="inline-checkbutton is-grid">
                <input className="inline-checkbutton__input" type="checkbox" disabled />
                <span className="inline-checkbutton__label">{l}</span>
              </label>
            ))}
          </div>
        </FilterRow>
        <FilterRow label="Eye Colour" chosen="Any">
          <div className="search-filter__checkbox-fields">
            {['Brown', 'Blue', 'Hazel', 'Green', 'Black', 'Grey'].map(l => (
              <label key={l} className="inline-checkbutton is-grid">
                <input className="inline-checkbutton__input" type="checkbox" disabled />
                <span className="inline-checkbutton__label">{l}</span>
              </label>
            ))}
          </div>
        </FilterRow>
      </div>
      <div className="filters-panel__footer">
        <button
          type="button"
          className="filters-panel__submit"
          onClick={() => { onSubmit(); onClose() }}
        >
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="20" height="20" aria-hidden="true">
            <path d="M21.373 24.527a13.46 13.46 0 01-7.853 2.513C6.053 27.04 0 20.987 0 13.52S6.053 0 13.52 0s13.52 6.053 13.52 13.52c0 2.912-.92 5.61-2.487 7.816.206.108.4.25.573.422l5.935 5.935a2.358 2.358 0 11-3.335 3.335l-5.935-5.935a2.358 2.358 0 01-.418-.566zm.895-11.008a8.748 8.748 0 11-17.497 0 8.748 8.748 0 0117.497 0z" fill="currentColor" />
          </svg>
          Search
        </button>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Profile card (node 1:101)                                           */
/* ------------------------------------------------------------------ */
function Card({
  profile,
  saved,
  onToggleSave,
  onOpen,
  onHide,
}: {
  profile: Profile
  saved: boolean
  onToggleSave: () => void
  onOpen: () => void
  onHide?: (id: number) => void
}) {
  return (
    <article className="card">
      <a
        className="card__photo"
        href={profile.href || `/profile/${profile.id}`}
        aria-label={`View ${profile.name}'s profile`}
        onClick={event => {
          event.preventDefault()
          onOpen()
        }}
      >
        <img
          src={photoFor(profile)}
          alt={`Photo of ${profile.name}`}
          loading="lazy"
          onError={event => {
            onHide?.(profile.id)
            const img = event.currentTarget as HTMLImageElement
            const cell = (img.closest('.pgrid__cell, .profile__grid-item, .stories__cell') as HTMLElement | null)
              ?? img.closest('.card') as HTMLElement | null
            if (cell) cell.style.display = 'none'
          }}
        />
      </a>

      <button
        className="card__fav"
        type="button"
        aria-pressed={saved}
        aria-label={saved ? `Remove ${profile.name} from favourites` : `Save ${profile.name} to favourites`}
        onClick={onToggleSave}
      >
        <img src={saved ? icons.starActive : icons.star} width={12} height={10.6641} alt="" />
      </button>

      <div className="card__badges">
        <span className="card__badge">{profile.category}</span>
        <span className="card__badge">
          <img src={icons.photos} width={13.5} height={12} alt="" />
          {profile.photos}
        </span>
        {profile.price && <span className="card__badge">{profile.price}</span>}
      </div>

      {profile.travel && (
        <p className="card__travel">
          <img src={icons.plane} width={13.5} height={12} alt="" />
          <span>{profile.travel}</span>
        </p>
      )}

      <div className="card__info">
        <h2 className="card__name">{profile.name}</h2>
        <p className="card__tagline">{profile.tagline}</p>
        <div className="card__meta">
          <span className="card__place">
            <img src={icons.home} width={13.5} height={12} alt="" />
            {profile.city}
          </span>
          {profile.availability && (
            <span className="card__avail">
              <i className="card__dot" />
              {profile.availability}
            </span>
          )}
        </div>
        <p className="card__desc">{profile.description}</p>
      </div>
    </article>
  )
}

/* ------------------------------------------------------------------ */
/* Results section (nodes 1:82 / 1:681)                                */
/* ------------------------------------------------------------------ */
function ProfileList({
  title,
  items,
  saved,
  onToggleSave,
  onOpen,
  onSeeAll,
  spaced = false,
  emptyMessage,
  onReset,
  onHide,
}: {
  title: string
  items: Profile[]
  saved: number[]
  onToggleSave: (id: number) => void
  onOpen: (id: number) => void
  onSeeAll: () => void
  spaced?: boolean
  emptyMessage?: string
  onReset?: () => void
  onHide?: (id: number) => void
}) {
  return (
    <section className={`plist${spaced ? ' plist--spaced' : ''}`}>
      <div className="plist__head">
        <div className="plist__head-inner">
          <h2>{title}</h2>
          <button type="button" className="see-all" onClick={onSeeAll}>
            See all
            <img src={icons.chevronRight} width={7.5} height={12} alt="" />
          </button>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="plist__body">
          <div className="plist__empty">
            <p>{emptyMessage ?? 'No profiles match your search just yet.'}</p>
            {onReset && (
              <button type="button" onClick={onReset}>
                Clear filters
              </button>
            )}
          </div>
        </div>
      ) : (
        <>
          <div className="plist__body">
            <div className="pgrid">
              {items.map(profile => (
                <div className="pgrid__cell" key={profile.id}>
                  <Card
                    profile={profile}
                    saved={saved.includes(profile.id)}
                    onToggleSave={() => onToggleSave(profile.id)}
                    onOpen={() => onOpen(profile.id)}
                    onHide={onHide}
                  />
                </div>
              ))}
            </div>
          </div>
          <div className="plist__foot">
            <div className="plist__rule">
              <button type="button" className="plist__more" onClick={onSeeAll}>
                More {title}
              </button>
            </div>
          </div>
        </>
      )}
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* Search results (node 1:4236)                                         */
/* ------------------------------------------------------------------ */
function ResultCard({
  profile,
  saved,
  onToggleSave,
  onOpen,
  onHide,
}: {
  profile: Profile
  saved: boolean
  onToggleSave: () => void
  onOpen: () => void
  onHide?: (id: number) => void
}) {
  return (
    <article className="rcard">
      <div className="rcard__media">
        <a
          href={profile.href || `/profile/${profile.id}`}
          aria-label={`View ${profile.name}'s profile`}
          onClick={event => {
            event.preventDefault()
            onOpen()
          }}
        >
          <img
            src={photoFor(profile)}
            alt={`Photo of ${profile.name}`}
            loading="lazy"
            onError={event => {
              onHide?.(profile.id)
              const img = event.currentTarget as HTMLImageElement
              const cell = (img.closest('.rgrid__cell') as HTMLElement | null)
                ?? img.closest('.rcard') as HTMLElement | null
              if (cell) cell.style.display = 'none'
            }}
          />
        </a>
        <button
          className="card__fav"
          type="button"
          aria-pressed={saved}
          aria-label={saved ? `Remove ${profile.name} from favourites` : `Save ${profile.name} to favourites`}
          onClick={onToggleSave}
        >
          <img src={saved ? icons.starActive : icons.star} width={12} height={10.6641} alt="" />
        </button>
      </div>
      <div className="rcard__info">
        <div className="rcard__badges">
          <span className="rcard__badge">{profile.category}</span>
          <span className="rcard__badge">
            <img src={icons.photos} width={13.5} height={12} alt="" />
            {profile.photos}
          </span>
          {profile.price && <span className="rcard__badge">{profile.price}</span>}
        </div>
        <h2 className="rcard__name">{profile.name}</h2>
        <p className="rcard__tagline">{profile.tagline}</p>
        <div className="rcard__meta">
          <span className="rcard__line">
            <img src={icons.home} width={13.5} height={12} alt="" />
            {profile.city}
          </span>
          <span className="rcard__line">
            <i className="card__dot" />
            {profile.availability}
          </span>
        </div>
        <p className="rcard__desc">{profile.description}</p>
      </div>
    </article>
  )
}

function PagerRow({ page, pages, onPage }: { page: number; pages: number; onPage: (n: number) => void }) {
  const isFirst = page <= 1
  const isLast = page >= pages
  return (
    <>
      {!isFirst && (
        <button
          type="button"
          className="pager-pill pager-pill--prev"
          onClick={() => onPage(page - 1)}
        >
          ‹ Prev
        </button>
      )}
      <PagerDropdown page={page} pages={pages} onPage={onPage} />
      {!isLast && (
        <button
          type="button"
          className="pager-pill pager-pill--next"
          onClick={() => onPage(page + 1)}
        >
          Next ›
        </button>
      )}
    </>
  )
}

function PagerDropdown({ page, pages, onPage }: { page: number; pages: number; onPage: (n: number) => void }) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const onDocClick = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    const onEsc = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', onDocClick)
    document.addEventListener('keydown', onEsc)
    return () => {
      document.removeEventListener('mousedown', onDocClick)
      document.removeEventListener('keydown', onEsc)
    }
  }, [open])
  const label = (n: number) => n === 1 ? 'First page' : n === pages ? 'Last page' : `Page ${n} of ${pages}`
  // Build the dropdown: FIRST + 5 pages centred around `page` + LAST (dedup/clamp)
  const items: number[] = [1]
  let windowStart = page - 2
  if (windowStart + 5 >= pages) windowStart = pages - 6
  if (windowStart < 2) windowStart = 2
  for (let n = windowStart; n < windowStart + 5 && n < pages; n += 1) items.push(n)
  if (pages > 1) items.push(pages)
  const unique = Array.from(new Set(items))
  return (
    <div className="pager-pill pager-pill--first page-chooser" ref={rootRef}>
      <button
        type="button"
        className="page-chooser__toggle"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen(value => !value)}
      >
        <span className="page-chooser__label">{label(page)}</span>
        <span className="page-chooser__chevron" aria-hidden="true" />
      </button>
      {open && (
        <ul className="page-chooser__menu" role="listbox">
          {unique.map(n => (
            <li key={n} role="option" aria-selected={n === page}>
              <button
                type="button"
                className={`page-chooser__item${n === page ? ' page-chooser__item--active' : ''}`}
                onClick={() => { onPage(n); setOpen(false) }}
              >
                {label(n)}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function ResultsPage({
  title,
  isCategoryView = false,
  items,
  total,
  page,
  pages,
  filters,
  onChange,
  onSubmit,
  saved,
  onToggleSave,
  onOpen,
  onPage,
  onReset,
  onPick,
  onHide,
}: {
  title: string
  isCategoryView?: boolean
  items: Profile[]
  total: number
  page: number
  pages: number
  filters: Filters
  onChange: (next: Partial<Filters>) => void
  onSubmit: () => void
  saved: number[]
  onToggleSave: (id: number) => void
  onOpen: (id: number) => void
  onPage: (page: number) => void
  onReset: () => void
  onPick: (tag: string) => void
  onHide?: (id: number) => void
}) {
  return (
    <>
      {isCategoryView && (
        <section className="rlist__intro">
          <div className="rlist__intro-inner">
            <h2 className="rlist__intro-title">Home of the independent escort</h2>
            <p className="rlist__intro-lead">
              Listing thousands of independent adult entertainers. Escorts, BDSM, kink, video, massage and much more.
            </p>
          </div>
        </section>
      )}
      <section className="rlist">
        {!isCategoryView && (
          <div className="rlist__head">
            <div className="rlist__head-inner">
              <h1 className="pagination-summary">Search for providers</h1>
              <p className="pagination-summary__count">
                Found <strong>{total.toLocaleString()}</strong> profiles
              </p>
            </div>
          </div>
        )}

        <SearchBar filters={filters} onChange={onChange} onSubmit={onSubmit} />

        {isCategoryView && (
          <div className="rlist__category-head">
            <div className="category-title-row">
              <h1 className="category-title">{title || 'Escorts available now'}</h1>
            </div>
            <p className="category-listing">
              Listing <strong>{total.toLocaleString()}</strong> profiles, page{' '}
              <strong>{page} of {Math.max(pages, 1)}</strong>
            </p>
          </div>
        )}

        {items.length === 0 ? (
          <div className="rlist__empty">
            <p>No profiles match your search. Try another city, distance or category.</p>
            <button type="button" className="btn-red" onClick={onReset}>
              Clear filters
            </button>
          </div>
        ) : (
          <>
            <div className="rlist__pager rlist__pager--top">
              <div className="rlist__pager-inner">
                <PagerRow page={page} pages={pages} onPage={onPage} />
              </div>
            </div>
            <div className="rlist__body">
              <div className="rgrid">
                {items.map(profile => (
                  <div className="rgrid__cell" key={profile.id}>
                    <ResultCard
                      profile={profile}
                      saved={saved.includes(profile.id)}
                      onToggleSave={() => onToggleSave(profile.id)}
                      onOpen={() => onOpen(profile.id)}
                      onHide={onHide}
                    />
                  </div>
                ))}
              </div>
            </div>
            <div className="rlist__pager">
              <div className="rlist__pager-inner">
                <PagerRow page={page} pages={pages} onPage={onPage} />
              </div>
            </div>
          </>
        )}
      </section>

      {isCategoryView && <Browse onPick={onPick} />}
    </>
  )
}

/* ------------------------------------------------------------------ */
/* Browse categories (node 1:1410)                                     */
/* ------------------------------------------------------------------ */
function Browse({ onPick }: { onPick: (tag: string) => void }) {
  return (
    <section className="browse">
      <div className="wrap-1320">
        <h2>Find just what you&rsquo;re looking for on Tryst</h2>
        <div className="browse__cols">
          {browseColumns.map(column => (
            <div className={`browse__col browse__col--${column.width}`} key={column.title}>
              <h3>{column.title}</h3>
              <div className="tag-list">
                {column.items.map(item => (
                  <button type="button" className="tag" key={item} onClick={() => onPick(item)}>
                    {item}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* Rest of the landing page content                                    */
/* ------------------------------------------------------------------ */
function HomeContent({
  onPick,
  onNotice,
  onGo,
}: {
  onPick: (tag: string) => void
  onNotice: (message: string) => void
  onGo: (path: string) => void
}) {
  const demo = (what: string) => () => onNotice(`Demo: "${what}" would open the full content on Tryst.link.`)
  return (
    <>
      {/* Testimonials — node 1:1411 */}
      <section className="band band--tint band--p48">
        <div className="wrap-1320">
          <div className="band__head band__head--219">
            <h2>What people say about Tryst</h2>
            <div className="band__lead">
              <p>We love hearing from people who use and love Tryst! Here are some of the things people have said about us.</p>
            </div>
          </div>
          <div className="quote-grid">
            {testimonials.map(item => (
              <div className="quote-cell" key={item.source}>
                <blockquote className="quote">
                  <p>{item.quote}</p>
                </blockquote>
                <p className="quote__source">{item.source}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Booking guide — node 1:1490 */}
      <section className="band band--p48">
        <div className="wrap-1320">
          <div className="band__head band__head--244">
            <h2>What to expect when booking a sex worker?</h2>
            <div className="band__lead">
              <p>
                We know how daunting it can be to see a sex worker for the first time, so we&rsquo;ve put together a super handy{' '}
                <L>Client Guide</L> to help ensure everything runs smoothly. Here are a few quick tips about what to expect!
              </p>
            </div>
          </div>
          <div className="trio">
            {bookingTips.map(tip => (
              <div className="trio__cell" key={tip.title}>
                <div className="panel panel--tint">
                  <h3>{tip.title}</h3>
                  <p>{tip.body}</p>
                </div>
              </div>
            ))}
            <div className="trio__cta">
              <button type="button" className="btn-red" onClick={() => onGo('/blog/client-resources')}>
                Read more on our Client Guide
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Interviews — nodes 1:1491 / 1:1503 / 1:1570 */}
      <section className="band band--tint band--pt48">
        <div className="wrap-1320">
          <div className="band__head band__head--218">
            <h2>A Tryst with, our interview series</h2>
            <div className="band__lead">
              <p>
                Get to know your favourite escorts, BDSM and massage providers from across the globe with our interview series,{' '}
                <L>A Tryst with!</L>
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="band band--tint">
        <div className="wrap-1140">
          <StoryRows items={interviews} variant="interview" onOpen={demo} />
        </div>
      </section>

      <section className="band band--tint">
        <div className="wrap-1320 band__afterCards">
          <div className="band__cta">
            <button type="button" className="btn-red" onClick={() => onGo('/blog')}>
              Read more interviews on our blog
            </button>
          </div>
          <div className="band__ruleWrap">
            <span className="band__rule" />
          </div>
        </div>
      </section>

      {/* Blog — nodes 1:1581 / 1:1593 / 1:1653 */}
      <section className="band band--tint">
        <div className="wrap-1320">
          <div className="band__head band__head--blog">
            <h2>Tryst.link Sex Worker Blog</h2>
            <div className="band__lead">
              <p>
                Get a behind the scenes look at the sex industry, learn how to become a better ally and keep up to date on all
                things Tryst.link.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="band band--tint">
        <div className="wrap-1140">
          <StoryRows items={blogPosts} variant="blog" onOpen={demo} />
        </div>
      </section>

      <section className="band band--tint">
        <div className="wrap-1320 band__cta band__cta--blog">
          <button type="button" className="btn-red" onClick={() => onGo('/blog')}>
            Read more articles on our blog
          </button>
        </div>
      </section>

      {/* Decriminalisation — node 1:1753 */}
      <section className="band band--p48">
        <div className="wrap-1320 longform">
          <h2 className="longform__h2">Why does sex work need to be decriminalised, not just legalised?</h2>
          <div className="longform__col">
            <p>
              The criminalisation of sex work, sex workers and/or their clients needlessly harms vulnerable people.{' '}
              <L>Advocating against evidence based policy</L>, abolitionists have{' '}
              <L>falsely touted the legalisation of sex work</L> as the best way to achieve harm minimisation. However, creating
              a narrow path of &lsquo;legal&rsquo; sex work necessitates the creation of illegal sex work which presents the same
              issues that we have now. The so-called <L>&lsquo;Nordic&rsquo; model</L> (aka the &ldquo;<L>Entrapment model</L>
              &rdquo;, &ldquo;<L>Swedish Model</L>&rdquo; or &ldquo;<L>Equality Model</L>&rdquo;) that some nations in Europe have
              adopted, does not criminalise providers but instead targets clients. This model has been proposed in some areas of
              the United States and Europe in an attempt to create safer working conditions for providers. However, it has been
              shown to <L>exacerbate dangerous issues for workers</L>, as clients are forced to break the law and workers could be
              targeted for encouraging criminal behaviour. Clients, having already broken the law to engage a provider, are more
              likely to commit further crimes or take advantage of vulnerable workers.
            </p>
            <p className="longform__p2">
              Extensive research has proven that decriminalisation is the most effective way of not only reducing violence against
              sex workers but also victims of exploitation as legislation and policing efforts can be channelled more effectively.
              Advocates backing the decriminalisation of sex work include <L>Amnesty International</L>, <L>ACLU</L>,{' '}
              <L>Human Rights Watch</L>, <L>Freedom Network USA [PDF]</L>, <L>Human Rights Campaign</L>, <L>UNAIDS [PDF]</L>,{' '}
              <L>The World Bank [PDF]</L> and the <L>World Health Organisation</L>. We encourage you to learn from the linked
              resources, call out misinformation and hold politicians to account when they choose to uphold harmful legislation.
            </p>
            <h3 className="longform__h3">Sex Workers on Decriminalisation</h3>
            <img className="longform__media-img" alt="Thumbnail from episode 6 showing Frenchy Paradise, stripper" src="https://discovery.tryst.a4cdn.org/packs/static/images/the-archive-decrim-beaf42f4a11e1a2336b5.jpg" />
            <div className="longform__btnRow">
              <button type="button" className="btn-dark" onClick={demo('Sex Workers on Decriminalisation')}>
                Learn more about Sex Workers in this series by The Archive
              </button>
            </div>
          </div>

          <div className="longform__ruleWrap">
            <span className="longform__rule" />
          </div>

          <div className="band__head band__head--295">
            <h2>How can I help the sex workers rights movement?</h2>
            <div className="band__lead band__lead--wide">
              <p>
                There are wonderful grass roots, peer-led sex worker organisations across the world doing important work, not only
                to keep sex workers safe, but also providing those who have been in exploitative situations with the resources to
                help them leave or re-enter the sex industry if they wish. A full list of local organisations and a little about
                who they are can be found in our <L>sex worker resources section</L>. Below we have put together a few simple ways
                you can help sex workers move towards a fairer working environment.
              </p>
            </div>
          </div>

          <div className="duo duo--tall">
            <div className="duo__cell">
              <div className="panel panel--tint">
                <h3>Donate and Volunteer</h3>
                <p className="panel__p">
                  We are finally starting to see more public awareness of the difficulties sex workers face thanks to a worldwide
                  movement of incredible sex work organisers. We strongly encourage connecting with your{' '}
                  <L>local sex work or harm reduction organisation</L>. Many are looking for volunteers to help with outreach or
                  organisation. If there isn&rsquo;t a local peer-led group in your area, you can always donate to nation wide
                  projects such as <L>SWOP USA</L>, <L>Scarlet Alliance</L>, <L>Aotearoa New Zealand Sex Workers&rsquo; Collective</L>,{' '}
                  <L>European Sex Workers&rsquo; Rights Alliance</L> or other harm reduction organisations.
                </p>
                <p className="panel__p panel__p--tight">
                  We have seen a rise in the number of organisations that are active in the sex industry that don&rsquo;t have sex
                  workers interests at heart. Often these groups seek to &ldquo;rescue&rdquo; sex workers claiming to be
                  &ldquo;Anti-trafficking&rdquo; organisations. Many of these organisations advocate against sex worker interests
                  and cause more harm than good to the community and victims of exploitation and human trafficking.
                </p>
              </div>
            </div>
            <div className="duo__cell">
              <div className="panel panel--tint">
                <h3>Help reduce stigma in the industry</h3>
                <p className="panel__p">
                  Another form of violence all sex workers experience is stigma. Harmful narratives around sex work are still being
                  perpetuated by the media. Their aim is to be sensationalistic and evoke disgust and shame. Sex workers face the
                  real world consequences of discrimination. One of the easiest ways to be an ally is to educate yourself and
                  address any prejudices or assumptions you have about sex workers. There are lots of resources available, from
                  articles, blog posts and social media feeds which have been written by sex workers about their lives, needs and
                  concerns. You can read <L>our interviews with sex workers</L> as a great starting point.
                </p>
              </div>
            </div>
            <div className="duo__cta">
              <button type="button" className="btn-red" onClick={() => onGo('/sex-work-faq')}>
                Find out more about sex work
              </button>
            </div>
          </div>

          <div className="longform__ruleWrap">
            <span className="longform__rule" />
          </div>

          <div className="band__head band__head--219b">
            <h2>Amplify and include the voices of Sex Workers</h2>
            <div className="band__lead band__lead--wide">
              <p>
                These harmful narratives mentioned previously, have been created and are being perpetuated by non sex workers. One
                way to combat this is by simply including and welcoming sex workers into your spaces.
              </p>
            </div>
          </div>

          <div className="duo duo--short">
            <div className="duo__cell">
              <div className="panel panel--tint">
                <p className="panel__p panel__p--flush">
                  <strong>If you&rsquo;re a reporter:</strong> Include sex workers in the development of your piece and follow best
                  practices for reporting on sex work. <L>You&rsquo;ll find a great guide to best practices when reporting on sex
                  work on our blog</L>.
                </p>
              </div>
              <div className="panel panel--tint panel--stacked">
                <p className="panel__p panel__p--flush">
                  <strong>If you&rsquo;re a business owner:</strong> Consider overlooking prostitution charges when hiring or create
                  a public inclusivity statement on your website. Many sex worker organisations would be more than happy to assist
                  in this if compensated.
                </p>
              </div>
            </div>
            <div className="duo__cell">
              <div className="panel panel--tint">
                <p className="panel__p panel__p--flush">
                  <strong>If you are a part of a group which advocates for change:</strong> There are sex workers in the communities
                  you advocate for and your organisation should reflect that. Amplify the voices of sex workers in your group and
                  listen to them. If they aren&rsquo;t out in your organisation yet, connect with your local sex worker organisation
                  and ask them how you can help your organisation be inclusive of sex workers. Sex workers are part of all of these
                  groups and should not be ignored. Ask them to speak on your panels and please make sure you pay them!
                </p>
              </div>
            </div>
            <div className="duo__cta">
              <button type="button" className="btn-red" onClick={() => onGo('/sex-work-faq')}>
                Find out more about sex work
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* How Tryst supports — node 1:1754 */}
      <section className="band band--tint band--p48">
        <div className="wrap-1320">
          <div className="band__head band__head--347">
            <h2>How does Tryst.link support sex workers?</h2>
            <div className="band__lead band__lead--wide">
              <p>
                Unlike many other advertising platforms, Tryst.link is run by sex workers and technologists as an alternative to
                sites like Backpage.com and others which have felt the wrath of FOSTA/SESTA. We hold the unique privilege of having
                direct ties to both the tech and sex industry, which has allowed us to build our products in-house, bootstrapped and
                without outside funding. We put sex workers first in a way that they haven&rsquo;t been by an escort directory
                before. We encourage feedback from both workers and clients on what they need and want from the platform and we
                consistently consult with sex workers and sex worker organisations on the development of our product. We&rsquo;re in
                it for the long run.
              </p>
            </div>
          </div>
          <div className="trio trio--support">
            {supportColumns.map(column => (
              <div className="trio__cell" key={column.title}>
                <div className="panel panel--white">
                  <p className="panel__p panel__p--flush">
                    <strong>{column.title}</strong> {column.body}
                  </p>
                </div>
              </div>
            ))}
            <div className="trio__cta">
              <button type="button" className="btn-red" onClick={() => onGo('/about/beginnings')}>
                Find out more about why we started Tryst.link
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Friends of Tryst — node 1:1783 */}
      <section className="band band--p48">
        <div className="wrap-1320">
          <div className="band__head band__head--318">
            <h2>Friends of Tryst</h2>
            <div className="band__lead band__lead--wide">
              <p>
                Through the development of Tryst we&rsquo;ve worked with a number of wonderful organizations to promote and grow our
                platform. These are just a handful of the generous sites who have lent a helping hand. From all of us at Tryst, we
                would like to say thank you!
              </p>
            </div>
            <div className="friends-list">
              {friends.map(friend => (
                <button type="button" className="tag" key={friend} onClick={() => onPick(friend)}>
                  {friend}
                </button>
              ))}
            </div>
          </div>
          <div className="artwork">
            <img className="artwork__img" alt="Exchange" src="https://discovery.tryst.a4cdn.org/packs/static/images/tryst-exoticcancer-0de86512fee43662c172.png" />
            <p className="artwork__credit">
              Artwork by <L>Exotic Cancer</L>
            </p>
          </div>
        </div>
      </section>
    </>
  )
}

/* demo link: does not navigate, only preserves the design style */
function L({ children }: { children: ReactNode }) {
  return (
    <a
      href="#demo"
      className="inline-link"
      onClick={event => {
        event.preventDefault()
        event.stopPropagation()
      }}
    >
      {children}
    </a>
  )
}

type StoryItem = { title: string; author: string; excerpt: string; tag?: string; image?: string }

function StoryRows({
  items,
  variant,
  onOpen,
}: {
  items: StoryItem[]
  variant: 'interview' | 'blog'
  onOpen: (title: string) => () => void
}) {
  const [a, b, ...rest] = items
  return (
    <div className={`stories stories--${variant}`}>
      <div className="stories__row stories__row--2">
        {[a, b].map(item => (
          <div className="stories__cell" key={item.title}>
            <Story item={item} big onOpen={onOpen} />
          </div>
        ))}
      </div>
      <div className="stories__row stories__row--3">
        {rest.map(item => (
          <div className="stories__cell" key={item.title}>
            <Story item={item} onOpen={onOpen} />
          </div>
        ))}
      </div>
    </div>
  )
}

function Story({ item, big = false, onOpen }: { item: StoryItem; big?: boolean; onOpen: (title: string) => () => void }) {
  return (
    <button type="button" className={`story${big ? ' story--big' : ''}`} onClick={onOpen(item.title)}>
      {item.image ? (
        <img className={`story__img${big ? ' story__img--big' : ''}`} src={item.image} alt={item.title} loading="lazy" />
      ) : (
        <span className={`story__media${big ? ' story__media--big' : ''}`} aria-hidden="true" />
      )}
      {item.tag && <span className="story__tag">{item.tag}</span>}
      <h3>{item.title}</h3>
      <p className="story__by">
        by <span>{item.author}</span>
      </p>
      {item.excerpt && <p className="story__excerpt">{item.excerpt}</p>}
    </button>
  )
}

/* ------------------------------------------------------------------ */
/* Footer (node 1:1835)                                                */
/* ------------------------------------------------------------------ */
function Footer({
  go,
  gender,
  onChangeGender,
  compact = false,
}: {
  go: (path: string) => void
  gender: string
  onChangeGender: () => void
  compact?: boolean
}) {
  const linkTarget: Record<string, string> = {
    // 'Login' va al dominio externo (lo mantiene el lead).
    Login: LOGIN_URL,
    Home: '/',
    'Sign Up': '/sign_up',
    'Memberships & Pricing': '/memberships',
    Locations: '/locations',
    'All Escorts': '/escorts',
    'Backpage Alternatives': '/blog/best-backpage-alternatives-that-real-escorts-actually-use-written-by-an-escort/',
    Blog: '/blog/',
    'TLC Donation Matching': '/tlc-donation-matching',
    Resources: '/blog/sex-work-resources/',
    '#AcceptanceMatters': 'https://www.acceptancematters.org/',
    'Escort Terms': '/blog/escort-terms-owo-fbsm-bbbj/',
    'Tryst.link FAQ': '/faq',
    'Sex Work FAQ': '/sex-work-faq',
    'Tryst Status': 'https://tryststatus.link/',
    'Help / Support': '/en-gb',
    About: '/about',
    Social: '/social',
    Terms: '/terms',
    Privacy: '/privacy',
    'Legal Notices': '/legal-notices',
    'Anti-Exploitation Policy': '/anti-exploitation',
  }
  const isExternal = (url: string) => /^https?:\/\//i.test(url)

  return (
    <footer className={`footer${compact ? ' footer--compact' : ''}`}>
      <div className="footer__inner">
        <div className="footer__top">
          <div className="footer__brand">
            <div className="footer__logos">
              <a href="/" title="Tryst Website" onClick={nav(go, '/')}>
                <img
                  className="footer--logo"
                  alt="Tryst.link"
                  src="https://discovery.tryst.a4cdn.org/packs/static/images/logo-dark-8e6535aacea5e45e9daa.svg"
                />
              </a>
              <a href="https://assemblyfour.com/" target="_blank" rel="noreferrer">
                <img
                  className="footer--a4"
                  alt="Assembly Four"
                  src="https://discovery.tryst.a4cdn.org/packs/static/images/a4-project-7aa67929cda298dae2ec.svg"
                />
              </a>
            </div>
            {!compact && (
            <div className="footer__prefs">
              <p className="footer__pref">
                Showing <strong>&nbsp;{gender}&nbsp;</strong> profiles
                <button type="button" className="footer__change" onClick={onChangeGender}>
                  <img src={icons.pencil} width={11.086} height={11.086} alt="" />
                  Change
                </button>
              </p>
              <p className="footer__pref">
                <strong>Language</strong>: English (International)
                <button type="button" className="footer__change" onClick={onChangeGender}>
                  <img src={icons.pencil} width={11.086} height={11.086} alt="" />
                  Change
                </button>
              </p>
            </div>
            )}
          </div>

          <div className="footer__navs">
            {footerNav.map(group => (
              <nav className="footer__nav" key={group.title}>
                <h3>{group.title}</h3>
                <ul>
                  {group.items.map(item => {
                    const url = linkTarget[item]
                    const external = url && isExternal(url)
                    return (
                      <li key={item}>
                        <a
                          href={url ?? '#'}
                          target={external ? '_blank' : undefined}
                          rel={external ? 'noreferrer' : undefined}
                          onClick={event => {
                            if (external) return
                            event.preventDefault()
                            if (url) go(url)
                          }}
                        >
                          {item}
                        </a>
                      </li>
                    )
                  })}
                </ul>
              </nav>
            ))}
          </div>
        </div>

        {!compact && (
        <div className="footer__cities">
          {footerCities.map(city => (
            <a
              key={city.href}
              href={city.href}
              onClick={event => {
                event.preventDefault()
                go(city.href)
              }}
            >
              {city.label}
            </a>
          ))}
        </div>
        )}

        <div className="footer__legal">
          <div>© 2018–2026, Assembly Four</div>
          <div>
            Location data provided by <a href="#geonames" onClick={event => event.preventDefault()}>GeoNames</a>, which is
            licensed under <a href="#cc" onClick={event => event.preventDefault()}>CC BY 4.0</a>
          </div>
        </div>
      </div>
    </footer>
  )
}

/* ------------------------------------------------------------------ */
/* Adult content disclaimer (node 1:2000)                              */
/* ------------------------------------------------------------------ */
function AgeGate({
  gender,
  onAgree,
  onDecline,
  declined,
  onChangeGender,
}: {
  gender: string
  onAgree: () => void
  onDecline: () => void
  declined: boolean
  onChangeGender: () => void
}) {
  if (declined) {
    return (
      <div className="agegate">
        <section className="agegate__declined" role="dialog" aria-modal="true" aria-labelledby="agegate-declined">
          <h2 id="agegate-declined">You need to be over 18 to continue</h2>
          <p>Thanks for letting us know. You can close this tab or go back to a safer corner of the internet.</p>
          <div className="agegate__actions">
            <button type="button" className="agegate__agree" onClick={onAgree}>
              I&rsquo;m over 18, let me in
            </button>
          </div>
        </section>
      </div>
    )
  }

  return (
    <div className="agegate">
      <section className="agegate__dialog" role="dialog" aria-modal="true" aria-labelledby="agegate-title">
        <div className="agegate__logo">
          <img src={icons.logoBig} width={191.979} height={59.9974} alt="Tryst" />
        </div>
        <h2 id="agegate-title">This website contains adult content</h2>
        <p>
          By continuing to use Tryst, you agree you&rsquo;re <strong>over the age of 18</strong> and have{' '}
          <strong>read and agreed</strong> to our{' '}
          <a href="#terms" onClick={event => event.preventDefault()}>terms</a>.
        </p>
        <p>
          <strong>Parents/guardians</strong>, you can learn more about online safety in the{' '}
          <a href="#parents" onClick={event => event.preventDefault()}>Assembly Four parents guide</a> to adult content.
        </p>
        <div className="agegate__actions">
          <button type="button" className="agegate__agree" onClick={onAgree}>
            Agree and close
          </button>
          <button type="button" className="agegate__decline" onClick={onDecline}>
            Decline
          </button>
        </div>
        <p className="agegate__showing">
          <span>
            Showing <strong>{gender}</strong> profiles
          </span>
          <img src={icons.pencil} width={12.3125} height={12.3125} alt="" />
          <button type="button" onClick={onChangeGender}>
            Change
          </button>
        </p>
      </section>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Profile page                                                        */
/* ------------------------------------------------------------------ */
function ProfilePage({
  profile,
  saved,
  onToggleSave,
  onBack: _onBack,
  onNotice,
  allProfiles,
  savedIds,
  onToggleSaveId,
  onOpenProfile,
  onHide,
  go,
}: {
  profile: Profile
  saved: boolean
  onToggleSave: () => void
  onBack: () => void
  onNotice: (message: string) => void
  allProfiles: Profile[]
  savedIds: number[]
  onToggleSaveId: (id: number) => void
  onOpenProfile: (id: number) => void
  onHide?: (id: number) => void
  go: (path: string) => void
}) {
  const messageHref = profile.href ? `${profile.href}/message` : `/profile/${profile.id}/message`
  const handleMessage = (e: ReactMouseEvent) => {
    e.preventDefault()
    go(messageHref)
  }
  // Report button goes to our internal /reports/new page (replica of
  // app.tryst.link/reports/new). Profile UUID is embedded in the photo CDN
  // path (…/profiles/<uuid>/photos/…), so pick it from there when available.
  const profileUuidMatch = (profile.photoUrl || '').match(/\/profiles\/([0-9a-f-]{36})\//i)
  const reportHref = profileUuidMatch
    ? `/reports/new?profile_id=${profileUuidMatch[1]}`
    : '/reports/new'
  const handleReport = (e: ReactMouseEvent) => {
    e.preventDefault()
    go(reportHref)
  }
  const galleryRef = useRef<HTMLDivElement>(null)
  const [activeSection, setActiveSection] = useState('')
  const galleryUrls = profile.photoUrls && profile.photoUrls.length > 0 ? profile.photoUrls : null
  const photoCount = galleryUrls ? galleryUrls.length : (Number(profile.photos) || 1)
  const mainPhoto = photoFor(profile)
  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
  const categoryToGender: Record<string, string> = { Escort: 'Woman', Massage: 'Woman', BDSM: 'Woman' }
  const displayGender = profile.gender || categoryToGender[profile.category] || 'Woman'
  const pronounForGender = (g: string): string => {
    const k = g.toLowerCase()
    if (k.includes('non-binary') || k.includes('non binary') || k.includes('nonbinary')) return 'Them'
    if (k.includes('trans man') || k === 'man') return 'Him'
    return 'Her'
  }
  const displayPronoun = profile.pronouns || pronounForGender(displayGender)
  const displayLastActive = profile.lastActive || (profile.availability === 'Today' ? 'Today' : profile.availability === 'Available' ? 'Today' : 'This week')
  const displayLocations = profile.locations || [profile.city.replace(/, US$/, ', United States').replace(/, (\w\w), /, (_, s) => `, ${s}, `)]

  useEffect(() => {
    const ids = ['profile-photos', 'profile-availability', 'profile-rates', 'profile-contact']
    const observer = new IntersectionObserver(
      entries => {
        for (const e of entries) {
          if (e.isIntersecting) setActiveSection(e.target.id)
        }
      },
      { rootMargin: '-80px 0px -60% 0px', threshold: 0 }
    )
    ids.forEach(id => { const el = document.getElementById(id); if (el) observer.observe(el) })
    return () => observer.disconnect()
  }, [])

  // Scroll choreography: scrolling down hides the main navbar and lets the
  // jump-bar take its place at top: 0. Scrolling up brings the navbar back
  // in front and slides the jump-bar out of view.
  useEffect(() => {
    // Only the profile jumpbar visibility. The Header hide/show on scroll is
    // handled globally in App via --beeline-top so it applies to every page.
    let prevY = window.scrollY
    let ticking = false
    const update = () => {
      const curY = window.scrollY
      const bar = document.querySelector('.profile__jumpbar') as HTMLElement | null
      const atTop = curY < 80
      const scrollingDown = curY > prevY
      if (atTop) bar?.classList.add('profile__jumpbar--hidden')
      else if (scrollingDown) bar?.classList.remove('profile__jumpbar--hidden')
      else if (curY < prevY) bar?.classList.add('profile__jumpbar--hidden')
      prevY = curY
      ticking = false
    }
    const onScroll = () => {
      if (!ticking) {
        requestAnimationFrame(update)
        ticking = true
      }
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const scrollGallery = (dir: number) => {
    galleryRef.current?.scrollBy({ left: dir * 300, behavior: 'smooth' })
  }

  const jumpTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
    setActiveSection(id)
  }

  const demo = (label: string) => () => onNotice(`Demo: ${label}`)

  return (
    <section className="profile">
      {/* Hero banner */}
      <div className="profile__hero">
        <div className="profile__hero-bg" style={{ backgroundImage: `url(${mainPhoto})` }} />
        <img
          className="profile__hero-img"
          src={mainPhoto}
          alt={profile.name}
          onError={event => { (event.currentTarget as HTMLImageElement).style.display = 'none' }}
        />
      </div>

      {/* Jump-to bar */}
      <div className="profile__jumpbar">
        <div className="profile__jumpbar-inner">
          <div className="profile__jumpbar-links">
            <span>Jump to</span>
            <button type="button" className={`profile__jumplink${activeSection === 'profile-photos' ? ' profile__jumplink--active' : ''}`} onClick={() => jumpTo('profile-photos')}>Photos</button>
            <button type="button" className={`profile__jumplink${activeSection === 'profile-availability' ? ' profile__jumplink--active' : ''}`} onClick={() => jumpTo('profile-availability')}>Availability</button>
            <button type="button" className={`profile__jumplink${activeSection === 'profile-rates' ? ' profile__jumplink--active' : ''}`} onClick={() => jumpTo('profile-rates')}>Rates</button>
            <button type="button" className={`profile__jumplink${activeSection === 'profile-contact' ? ' profile__jumplink--active' : ''}`} onClick={() => jumpTo('profile-contact')}>Contact</button>
          </div>
          <button type="button" className="profile__fav-btn" onClick={onToggleSave} aria-label="Favourite">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16" aria-hidden="true">
              {saved
                ? <path d="M3.612 15.443c-.386.198-.824-.149-.746-.592l.83-4.73L.173 6.765c-.329-.314-.158-.888.283-.95l4.898-.696L7.538.792c.197-.39.73-.39.927 0l2.184 4.327 4.898.696c.441.062.612.636.282.95l-3.522 3.356.83 4.73c.078.443-.36.79-.746.592L8 13.187l-4.389 2.256z"/>
                : <path d="M2.866 14.85c-.078.444.36.791.746.593l4.39-2.256 4.389 2.256c.386.198.824-.149.746-.592l-.83-4.73 3.522-3.356c.33-.314.16-.888-.282-.95l-4.898-.696L8.465.792a.513.513 0 0 0-.927 0L5.354 5.12l-4.898.696c-.441.062-.612.636-.283.95l3.523 3.356-.83 4.73zm4.905-2.767-3.686 1.894.694-3.957a.56.56 0 0 0-.163-.505L1.71 6.745l4.052-.576a.53.53 0 0 0 .393-.288L8 2.223l1.847 3.658a.53.53 0 0 0 .393.288l4.052.575-2.906 2.77a.56.56 0 0 0-.163.506l.694 3.957-3.686-1.894a.5.5 0 0 0-.461 0z"/>
              }
            </svg>
            Favourite
          </button>
        </div>
      </div>

      <div className="profile__inner">
        {/* Name + bio + sidebar */}
        <div className="profile__info-layout">
          <div className="profile__bio-col">
            <h1 className="profile__name">{profile.name}</h1>
            {profile.tagline && <p className="profile__tagline-red">{profile.tagline}</p>}
            <div className="profile__pronouns">
              <span className="profile__pronouns-badge">{displayPronoun}</span>
              <a
                className="profile__pronouns-help"
                href="https://help.tryst.link/en-gb/14/147"
                target="_blank"
                rel="noreferrer"
                title="Why is it important to use the correct pronouns?"
                aria-label="Why is it important to use the correct pronouns?"
              >
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="14" height="14" fill="currentColor" aria-hidden="true">
                  <path d="M256 512A256 256 0 1 0 256 0a256 256 0 1 0 0 512zM169.8 165.3c7.9-22.3 29.1-37.3 52.8-37.3l58.3 0c34.9 0 63.1 28.3 63.1 63.1c0 22.6-12.1 43.5-31.7 54.8L280 264.4c-.2 13-10.9 23.6-24 23.6c-13.3 0-24-10.7-24-24l0-13.5c0-8.6 4.6-16.5 12.1-20.8l44.3-25.4c4.7-2.7 7.6-7.7 7.6-13.1c0-8.4-6.8-15.1-15.1-15.1l-58.3 0c-3.4 0-6.4 2.1-7.5 5.3l-.4 1.2c-4.4 12.5-18.2 19-30.6 14.6s-19-18.2-14.6-30.6l.4-1.2zM224 352a32 32 0 1 1 64 0 32 32 0 1 1 -64 0z" />
                </svg>
              </a>
            </div>
            <div className="profile__body">{profile.description}</div>
          </div>
          <div className="profile__sidebar">
            <span className="profile__badge profile__badge--active">
              <span className="profile__badge-icon">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" aria-hidden="true"><path d="M256 0a256 256 0 1 1 0 512A256 256 0 1 1 256 0zM232 120l0 136c0 8 4 15.5 10.7 20l96 64c11 7.4 25.9 4.4 33.3-6.7s4.4-25.9-6.7-33.3L280 243.2 280 120c0-13.3-10.7-24-24-24s-24 10.7-24 24z"/></svg>
              </span>
              Last active&nbsp;{displayLastActive.toLowerCase()}
            </span>
            {displayLocations.map(loc => (
              <button key={loc} type="button" className="profile__badge" onClick={demo(loc)}>
                <span className="profile__badge-icon">
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 576 512" aria-hidden="true"><path d="M575.8 255.5c0 18-15 32.1-32 32.1l-32 0 .7 160.2c0 2.7-.2 5.4-.5 8.1l0 16.2c0 22.1-17.9 40-40 40l-16 0c-1.1 0-2.2 0-3.3-.1c-1.4 .1-2.8 .1-4.2 .1L416 512l-24 0c-22.1 0-40-17.9-40-40l0-24 0-64c0-17.7-14.3-32-32-32l-64 0c-17.7 0-32 14.3-32 32l0 64 0 24c0 22.1-17.9 40-40 40l-24 0-31.9 0c-1.5 0-3-.1-4.5-.2c-1.2 .1-2.4 .2-3.6 .2l-16 0c-22.1 0-40-17.9-40-40l0-112c0-.9 0-1.9 .1-2.8l0-69.7-32 0c-18 0-32-14-32-32.1c0-9 3-17 10-24L266.4 8c7-7 15-8 22-8s15 2 21 7L564.8 231.5c8 7 12 15 11 24z"/></svg>
                </span>
                {loc}
              </button>
            ))}
            <span className="profile__badge">
              <span className="profile__badge-icon">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 384 512" aria-hidden="true"><path d="M192 144a112 112 0 1 1 0 224 112 112 0 1 1 0-224zm0 288a176 176 0 1 0 0-352 176 176 0 1 0 0 352z"/></svg>
              </span>
              {displayGender}
            </span>
          </div>
        </div>
      </div>

      {/* Photo gallery – full width, outside profile__inner */}
      <div className="profile__gallery-section" id="profile-photos">
        <div className="profile__gallery-wrap">
          <button type="button" className="profile__gallery-arrow profile__gallery-arrow--left" onClick={() => scrollGallery(-1)} aria-label="Scroll left">&lsaquo;</button>
          <div className="profile__gallery" ref={galleryRef}>
            {Array.from({ length: Math.min(photoCount, 20) }).map((_, i) => (
              <div className="profile__gallery-item" key={i}>
                <img
                  src={galleryUrls ? galleryUrls[i] : mainPhoto}
                  alt={`${profile.name} photo ${i + 1}`}
                  onError={event => {
                    const img = event.currentTarget as HTMLImageElement
                    const cell = img.closest('.profile__gallery-item') as HTMLElement | null
                    if (cell) cell.style.display = 'none'
                  }}
                />
              </div>
            ))}
          </div>
          <button type="button" className="profile__gallery-arrow profile__gallery-arrow--right" onClick={() => scrollGallery(1)} aria-label="Scroll right">&rsaquo;</button>
        </div>
      </div>

      <div className="profile__inner">
        {/* Report */}
        <div className="profile__report-row">
          <a
            className="profile__report-btn btn btn-sm btn-red"
            href={reportHref}
            onClick={handleReport}
          >
            Report this profile
          </a>
        </div>

        {/* Details + Availability */}
        <div className="profile__details-layout" id="profile-availability">
          <div className="profile__details-col">
            <div className="profile__detail-group">
              <h4>Based in</h4>
              <div>{displayLocations.map(loc => <button key={loc} type="button" className="profile__detail-link" onClick={demo(loc)}>{loc}</button>)}</div>
            </div>
            {profile.catersTo && (
              <div className="profile__detail-group">
                <h4>Caters to</h4>
                <p>{profile.catersTo}</p>
              </div>
            )}
            <div className="profile__detail-row">
              <div><h4>Last active</h4><p>{displayLastActive}</p></div>
              <div><h4>Gender</h4><p>&#9792; {displayGender} ({profile.pronouns || 'She/Her/Hers'})</p></div>
              {profile.age && <div><h4>Age</h4><p>{profile.age}</p></div>}
            </div>
            <div className="profile__detail-row">
              {profile.bodyType && <div><h4>Body Type</h4><p>{profile.bodyType}</p></div>}
              {profile.height && <div><h4>Height</h4><p>{profile.height}</p></div>}
              {profile.ethnicity && <div><h4>Ethnicity</h4><p>{profile.ethnicity}</p></div>}
              {profile.cupSize && <div><h4>Cup Size</h4><p>{profile.cupSize}</p></div>}
              {profile.hairColour && <div><h4>Hair Colour</h4><p>{profile.hairColour}</p></div>}
            </div>
            <div className="profile__detail-row">
              {profile.shoeSize && <div><h4>Shoe Size</h4><p>{profile.shoeSize}</p></div>}
              {profile.eyeColour && <div><h4>Eye Colour</h4><p>{profile.eyeColour}</p></div>}
            </div>
            {profile.languages && profile.languages.length > 0 && (
              <div className="profile__detail-group">
                <h4>Languages</h4>
                <p>{profile.languages.join(', ')}</p>
              </div>
            )}
          </div>
          <div className="profile__avail-col">
            <h2 className="profile__avail-title">Availability</h2>
            {days.map(day => {
              const slot = profile.weeklyAvailability?.[day] || 'Unavailable'
              return (
                <div className="profile__avail-day" key={day}>
                  <h4>{day}</h4>
                  <span className={`profile__avail-slot${slot === 'Unavailable' ? ' profile__avail-slot--off' : ''}`}>{slot}</span>
                </div>
              )
            })}
          </div>
        </div>

        {/* Tour Schedule */}
        {profile.tourSchedule && profile.tourSchedule.length > 0 && (
          <div className="profile__tour-section">
            <h3>Tour Schedule</h3>
            {profile.tourSchedule.map((t, i) => (
              <div className="profile__tour-row" key={`${t.city}-${t.dates}-${i}`}>
                <button type="button" className="profile__detail-link" onClick={demo(t.city)}>{t.city}</button>
                <strong>{t.dates}</strong>
              </div>
            ))}
          </div>
        )}

        {/* Rates */}
        {(profile.incallRates || profile.outcallRates || profile.touringRates || profile.onlineRates || profile.price) && (
          <div className="profile__rates-layout" id="profile-rates">
            {(profile.incallRates || profile.price) && (
              <div className="profile__rate-card">
                <h3>Incall</h3>
                {profile.incallRates ? profile.incallRates.map((r, i) => (
                  <div className="profile__rate-block" key={`${r.duration}-${i}`}>
                    <div className="profile__rate-line"><strong>{r.duration}</strong><strong>{r.price}</strong></div>
                    {r.note && <p className="profile__rate-note">{r.note}</p>}
                  </div>
                )) : profile.price && <div className="profile__rate-line"><strong>1 hour</strong><strong>{profile.price}</strong></div>}
              </div>
            )}
            {profile.outcallRates && (
              <div className="profile__rate-card">
                <h3>Outcall</h3>
                {profile.outcallRates.map((r, i) => (
                  <div className="profile__rate-block" key={`${r.duration}-${i}`}>
                    <div className="profile__rate-line"><strong>{r.duration}</strong><strong>{r.price}</strong></div>
                    {r.note && <p className="profile__rate-note">{r.note}</p>}
                  </div>
                ))}
              </div>
            )}
            {profile.touringRates && (
              <div className="profile__rate-card">
                <h3>Touring</h3>
                {profile.touringRates.map((r, i) => (
                  <div className="profile__rate-block" key={`${r.duration}-${i}`}>
                    <div className="profile__rate-line"><strong>{r.duration}</strong><strong>{r.price}</strong></div>
                    {r.note && <p className="profile__rate-note">{r.note}</p>}
                  </div>
                ))}
              </div>
            )}
            {profile.onlineRates && (
              <div className="profile__rate-card">
                <h3>Online</h3>
                {profile.onlineRates.map((r, i) => (
                  <div className="profile__rate-block" key={`${r.duration}-${i}`}>
                    <div className="profile__rate-line"><strong>{r.duration}</strong><strong>{r.price}</strong></div>
                    {r.note && <p className="profile__rate-note">{r.note}</p>}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Deposits & Cancellations */}
        {(profile.deposits || profile.cancellations) && (
          <div className="profile__policy-layout">
            {profile.deposits && (
              <div className="profile__policy-card">
                <h3>Deposits</h3>
                <p>{profile.deposits}</p>
              </div>
            )}
            {profile.cancellations && (
              <div className="profile__policy-card">
                <h3>Cancellations</h3>
                <p>{profile.cancellations}</p>
              </div>
            )}
          </div>
        )}

        {/* Contact */}
        <div className="profile__contact-section" id="profile-contact">
          <div className="profile__contact-header">
            <h2>Contact</h2>
            <a
              className="btn-red profile__message-btn btn btn-red rounded-1"
              href={messageHref}
              onClick={handleMessage}
              data-analytics-action="Message"
            >
              <span className="profile__msg-icon">&#9993;</span>
              <span>Message Me</span>
            </a>
          </div>
          {profile.socialLinks && profile.socialLinks.length > 0 && (
            <div className="profile__social-list">
              {profile.socialLinks.map(s => (
                <div className="profile__social-row" key={s.platform}>
                  <span className="profile__social-platform"><span className="profile__lock-icon">&#128274;</span> {s.platform}</span>
                  <button type="button" className="profile__detail-link" onClick={demo(s.handle)}>{s.handle}</button>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>

      {/* Similar profiles: same category, preferring the same city */}
      {(() => {
        const sameCategory = allProfiles.filter(p => p.id !== profile.id && p.category === profile.category)
        const sameCity = sameCategory.filter(p => p.city === profile.city)
        const similar = [...sameCity, ...sameCategory.filter(p => p.city !== profile.city)].slice(0, 12)
        const similarIds = new Set(similar.map(p => p.id))
        // Deterministic "random" sample for Recommended: skip the similar ones,
        // start from an offset derived from profile.id so each profile gets a
        // different window.
        const pool = allProfiles.filter(p => p.id !== profile.id && !similarIds.has(p.id))
        const offset = (profile.id * 37) % Math.max(1, pool.length - 12)
        const recommended = pool.slice(offset, offset + 12)
        return (
          <>
            <div className="profile__section-header">
              <div className="profile__section-header-inner">
                <h2>Similar profiles</h2>
              </div>
            </div>
            <div className="profile__dark-band">
              <div className="profile__dark-band-inner">
                <div className="profile__grid">
                  {similar.map(p => (
                    <Card
                      key={p.id}
                      profile={p}
                      saved={savedIds.includes(p.id)}
                      onToggleSave={() => onToggleSaveId(p.id)}
                      onOpen={() => onOpenProfile(p.id)}
                      onHide={onHide}
                    />
                  ))}
                </div>
                <div className="profile__grid-action">
                  <button type="button" className="btn-red" onClick={() => onNotice('Demo: View more similar profiles')}>View more similar profiles</button>
                </div>
              </div>
            </div>

            <div className="profile__section-header">
              <div className="profile__section-header-inner">
                <h2>Recommended for you</h2>
              </div>
            </div>
            <div className="profile__dark-band">
              <div className="profile__dark-band-inner">
                <div className="profile__grid">
                  {recommended.map(p => (
                    <Card
                      key={p.id}
                      profile={p}
                      saved={savedIds.includes(p.id)}
                      onToggleSave={() => onToggleSaveId(p.id)}
                      onOpen={() => onOpenProfile(p.id)}
                      onHide={onHide}
                    />
                  ))}
                </div>
              </div>
            </div>
          </>
        )
      })()}

      {/* What people say about Tryst */}
      <div className="profile__testimonial">
        <div className="profile__testimonial-inner">
          <div className="profile__testimonial-left">
            <h2>What people say about Tryst</h2>
            <p>We love hearing from people who use and love Tryst! Here are some of the things people have said about us.</p>
          </div>
          <div className="profile__testimonial-right">
            <p className="profile__testimonial-quote">Thank you for being so supportive of the sw community. I really appreciate yall. Sw organizations just do so much for us and I love the sense of community that y'all cultivate. That being said it really feels better giving y'all money then the shady other advertising sites. Thank you!!!</p>
            <p className="profile__testimonial-attr">September 2022 | via Email</p>
          </div>
        </div>
      </div>

    </section>
  )
}

/* ------------------------------------------------------------------ */
/* Blog (nodes 27:5226 & 27:6229) — blog sub-site skin                 */
/* ------------------------------------------------------------------ */
function BlogShell({
  active,
  go,
  intro,
  posts,
  onNotice,
}: {
  active: string
  go: (path: string) => void
  intro?: { title: string; body: string }
  posts: BlogCard[]
  onNotice: (m: string) => void
}) {
  const open = (title: string) => () => onNotice(`Demo: "${title}" would open the full article.`)
  return (
    <div className="blog">
      <header className="blog__head">
        <a className="blog__logo" href="/blog" onClick={nav(go, '/blog')}>
          <img src={icons.blogLogo} width={285.5} height={96} alt="Tryst.link Blog" />
        </a>
        <nav className="blog__nav">
          <ul>
            {blogNav.map(item => (
              <li key={item}>
                <button
                  type="button"
                  className={item.toLowerCase() === active ? 'is-active' : undefined}
                  onClick={() =>
                    item === 'Find escorts'
                      ? go('/')
                      : item === 'Client resources'
                        ? go('/blog/client-resources')
                        : item === 'Home'
                          ? go('/blog')
                          : onNotice(`Demo: the "${item}" blog section is not included in the build.`)
                  }
                >
                  {item}
                </button>
              </li>
            ))}
          </ul>
          <span className="blog__search" aria-hidden="true">
            <img src={icons.blogSearch} width={20} height={20} alt="" />
          </span>
        </nav>
      </header>

      <main className="blog__body">
        {intro && (
          <div className="blog__intro">
            <h1>{intro.title}</h1>
            <p>{intro.body}</p>
          </div>
        )}

        <div className="blog__grid">
          {posts.map(post => (
            <article className={`bpost${post.wide ? ' bpost--wide' : ''}`} key={post.title}>
              <button type="button" className="bpost__media" onClick={open(post.title)}>
                {post.img ? <img src={blogImages[post.img]} alt="" loading="lazy" /> : <span className="bpost__blank" />}
              </button>
              <p className="bpost__tag">{post.tag}</p>
              <h2>
                <button type="button" onClick={open(post.title)}>
                  {post.title}
                </button>
              </h2>
              <p className="bpost__meta">
                {post.date} <span>/</span> {post.author}
              </p>
            </article>
          ))}
        </div>

        <div className="blog__more">
          <button type="button" onClick={() => onNotice('Demo: the archive only contains the first page of articles.')}>
            More Posts
          </button>
        </div>
      </main>

      <footer className="blog__foot">
        <h2>Tags</h2>
        <ul>
          {blogTags.map(tag => (
            <li key={tag}>
              <button type="button" onClick={() => onNotice(`Demo: the "${tag}" tag does not have a page in the archive.`)}>
                {tag}
              </button>
            </li>
          ))}
        </ul>
        <p className="blog__copy">© Tryst.link Blog · Published with Ghost &amp; Nubia</p>
      </footer>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Sex work FAQ (node 27:6946)                                          */
/* ------------------------------------------------------------------ */
const SEX_WORK_FAQ_CARDS: FaqCard[] = [
  {
    q: 'Why do people get into sex work?',
    body: (
      <>
        <p>The sex industry is made up of an incredibly diverse set of individuals, predominately people from marginalised communities. Their experiences within the sex industry are unique and can be different from worker to worker.</p>
        <p>For many, sex work isn't optional, it is survival. Around the world there are communities of sex workers who lack adequate social safety nets. For these communities, sex work is a stand-in for the welfare system that has failed them. Others started their journey in sex work because they have found it preferential to other employment options in the capitalist structure that dominates life in society today.</p>
      </>
    ),
  },
  {
    q: 'Why does sex work need to be decriminalised, not just legalised?',
    body: (
      <>
        <p>Many laws and policies currently used to police the sex industry are moralistic and based on <a href="https://www.opendemocracy.net/en/beyond-trafficking-and-slavery/dont-call-it-sex-trafficking/" target="_blank" rel="noreferrer">misunderstandings of consensual sex work and human trafficking &amp; exploitation</a>. These laws have not only been ineffective in <a href="https://newrepublic.com/article/162823/sex-trafficking-sex-work-sesta-fosta" target="_blank" rel="noreferrer">reducing trafficking</a>, but are responsible for the deaths of and violence towards many sex workers globally. Thanks to the work of thousands of dedicated sex worker organisers throughout the world, change appears to be on the horizon. A number of leading human rights organisations including <a href="https://www.hrw.org/news/2019/08/07/why-sex-work-should-be-decriminalized" target="_blank" rel="noreferrer">Human Rights Watch</a>, <a href="https://www.amnesty.org/en/qa-policy-to-protect-the-human-rights-of-sex-workers/" target="_blank" rel="noreferrer">Amnesty International</a> and the <a href="https://www.thenewhumanitarian.org/news/2012/12/18/new-who-guidelines-urge-decriminalization-sex-work" target="_blank" rel="noreferrer">World Health Organisation</a> have come out in support of sex work.</p>
        <p>Legalisation means providing some legal framework for some sex workers, but still leaves some sex workers having to break the law to get by. Decriminalising all sex work means <a href="https://decriminalizesex.work/issues-advocacy/international/" target="_blank" rel="noreferrer">reducing the risk of exploitation</a> as sex workers would have the option to report abuse without facing persecutory violence. Human trafficking and exploitation in the sex industry would also likely decline. Sex workers who do not have access to community support or police protection are more likely to become involved with traffickers, organised crime, or exploitative third parties.</p>
        <p>However, many current decriminalisation frameworks exclude protections for <a href="https://www.papermag.com/red-canary-song-interview-2641163041.html" target="_blank" rel="noreferrer">migrant and undocumented workers</a>. Unfortunately we can't untether sex work from the racist hetero-patriarchy that is dividing communities.</p>
      </>
    ),
  },
  {
    q: 'Why are Anti Trafficking orgs often harmful to sex workers?',
    body: (
      <p>We recommend that you are extremely cautious about sharing sex work or trafficking statistics which are not endorsed by a sex work advocacy organisation. Many of these statistics are not only blatantly made up (some have even <a href="https://www.washingtonpost.com/news/fact-checker/wp/2015/07/02/are-there-hundreds-of-thousands-of-sex-trafficked-runaways-in-the-united-states/" target="_blank" rel="noreferrer">been denounced</a> by the initial researcher) but they are often used as the basis for harmful carceral legislation. If you would like to educate yourself on human trafficking and sex work, please take a look at our <a href="/blog/sex-work-resources/">recommended reading list</a>.</p>
    ),
  },
  {
    q: 'Why is sex work stigmatised?',
    body: (
      <p>The taboos around sex are pervasive enough in society that the sex industry is viewed with an air of disdain and suspicion. Sex workers, who are entrenched in the sex industry, are radically misunderstood. This misunderstanding has lead to cultural <a href="https://theconversation.com/the-stigma-of-sex-work-comes-with-a-high-cost-79657" target="_blank" rel="noreferrer">stigma against the work</a> that sex workers do.</p>
    ),
  },
  {
    q: 'Why are many sex workers politically engaged?',
    body: (
      <>
        <p>Everyone seems to have an opinion on sex work. The existence of sex work is political because opponents are denying the right for sex work to exist in any capacity. Considering the multitude of people opposed to sex work, sex workers are forced to live in highly politically charged positions. Organisations have weaponised morality to use as a crutch in blaming sex workers for unrelated societal issues. Sex work is also heavily legislated across the world, with only a handful of countries with full decriminalisation.</p>
        <p>Sex work is inherently intersectional, there is a lot of overlap between sex workers and other marginalised communities. The oppression of our communities necessitate political involvement.</p>
      </>
    ),
  },
  {
    q: 'What is FOSTA/SESTA?',
    body: (
      <p>In April 2018, U.S Congress passed a devastating bill package called FOSTA/SESTA (Fight Online Sex Trafficking Act/Stop Enabling Sex Traffickers Act) which saw the beginning of a new era of online violence against sex workers. Under the guise of fighting child sex trafficking, FOSTA/SESTA weakened Section 230 of the Communications Decency Act, making websites responsible for the content their users post. Many websites had a knee jerk reaction and booted sex workers from their platform in fear of prosecution. Further, emboldened authorities were able to take down <a href="http://backpage.com/" target="_blank" rel="noreferrer">Backpage.com</a>, one of the largest advertising sites; sex workers aren't safe anywhere online.</p>
    ),
  },
]

const SEX_WORK_FAQ_VIDEOS = [
  { title: 'The Biggest Challenges Facing Sex Workers', href: 'https://www.youtube.com/watch?v=knjfRnn3HiE', img: 'https://discovery.tryst.a4cdn.org/packs/static/images/the-archive-biggest-challenges-3f2bd9ff344f50820e4f.jpg' },
  { title: 'What Sex Workers Wish the Public Knew', href: 'https://www.youtube.com/watch?v=9cErWVFvdus', img: 'https://discovery.tryst.a4cdn.org/packs/static/images/the-archive-things-to-know-cdc3203cb7e4d3603dfb.jpg' },
  { title: 'Sex Workers on Decriminalisation', href: 'https://www.youtube.com/watch?v=FhxH9GHO9ew', img: 'https://discovery.tryst.a4cdn.org/packs/static/images/the-archive-decrim-beaf42f4a11e1a2336b5.jpg' },
]

function SexWorkFaqPage({ go, onNotice: _onNotice }: { go: (path: string) => void; onNotice: (m: string) => void }) {
  const nav = (path: string) => (e: ReactMouseEvent) => {
    e.preventDefault()
    go(path)
  }
  return (
    <section className="trystfaq">
      <div className="trystfaq__hero">
        <div className="trystfaq__container">
          <div className="trystfaq__hero-row">
            <h1>Frequently Asked Questions About Sex Work</h1>
          </div>
        </div>
      </div>

      <div className="trystfaq__band">
        <div className="trystfaq__container">
          <div className="trystfaq__grid">
            {SEX_WORK_FAQ_CARDS.map(card => (
              <article key={card.q} className="trystfaq__card">
                <h3>{card.q}</h3>
                <div className="trystfaq__body">{card.body}</div>
              </article>
            ))}
          </div>
        </div>
      </div>

      <div className="trystfaq__band trystfaq__band--tint">
        <div className="trystfaq__container">
          <h2 className="trystfaq__section-title">Want to know more about sex work?</h2>
          <p className="trystfaq__still-text">
            Most places in the world will have a sex worker organisation or harm reduction group who are dedicated to helping
            workers. These groups often have a multitude of educational resources, as well as reducing the harm perpetuated to
            sex workers and trafficking victims. We've put together a <a href="/blog/sex-work-resources/" onClick={nav('/blog/sex-work-resources/')}>global list of organisations</a> working to better the lives of sex workers.
          </p>
          <div className="trystfaq__buttons">
            <a className="trystfaq__btn" href="/blog/sex-work-resources/" onClick={nav('/blog/sex-work-resources/')}>Sex Work Resources</a>
            <a className="trystfaq__btn" href="/blog" onClick={nav('/blog')}>Tryst Blog</a>
          </div>

          <div className="trystfaq__videos">
            {SEX_WORK_FAQ_VIDEOS.map(v => (
              <a key={v.title} className="trystfaq__video" href={v.href} target="_blank" rel="noreferrer">
                <img src={v.img} alt={v.title} loading="lazy" />
                <p>{v.title}</p>
              </a>
            ))}
          </div>
          <div className="trystfaq__playlist">
            <a className="trystfaq__btn trystfaq__btn--primary" href="https://www.youtube.com/playlist?list=PLEldj03Zp1_J_DbyGJNVZSRGWOkk4Ct8h" target="_blank" rel="noreferrer">Check out the playlist of the whole series</a>
          </div>
        </div>
      </div>

      <div className="trystfaq__artwork">
        <div className="trystfaq__artwork-image" aria-hidden="true" />
        <p className="trystfaq__artwork-credit">
          Artwork by <a href="https://www.exoticcancer.com" target="_blank" rel="noreferrer">Exotic Cancer</a>
        </p>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* Tryst.link FAQ (/faq)                                               */
/* ------------------------------------------------------------------ */
type FaqCard = {
  q: string
  body: ReactNode
  cta?: { label: string; href: string; external?: boolean }
}
type FaqSection = { title: string; cards: FaqCard[] }

const FAQ_SECTIONS: FaqSection[] = [
  {
    title: 'General',
    cards: [
      {
        q: 'Who runs Tryst?',
        body: (
          <p>
            A sex work and technologist run social enterprise called{' '}
            <a href="https://assemblyfour.com/" target="_blank" rel="noreferrer">Assembly Four</a> created and runs Tryst. You
            may know of us from our first project,{' '}
            <a href="https://switter.at/about" target="_blank" rel="noreferrer">Switter</a>.
          </p>
        ),
        cta: { label: 'You can read more about why we started Tryst', href: '/about' },
      },
      {
        q: 'Are the providers on Tryst verified?',
        body: (
          <p>
            In order to have an ad which is live on Tryst, workers must submit photo verification. We use this in combination
            with a handful of other methods to ensure that the person pictured in the advertisement is real and matches the
            photos. Of course, like any site offering verified profiles, this drastically reduces the likelihood of fake
            profiles but cannot guarantee 100% authenticity. We always encourage prospective clients to do their own due
            diligence. We have put together a number of articles in our client guide, to help ensure that clients have the
            best possible experience on Tryst.
          </p>
        ),
        cta: { label: 'How do I become verified?', href: 'https://help.tryst.link/en-gb/18/74', external: true },
      },
      {
        q: 'How does Tryst give back to the community?',
        body: (
          <p>
            Assembly Four has ties to both the sex industry and the tech world which has allowed for the creation of a unique
            product that cares for workers in much more explicit ways than other advertising platforms. In the vast majority of
            cases, sex workers' interests are not being put first by these other platforms. Workers are exploited and put in
            harm's way by platforms that do not have the entrenched security and value system that Tryst.link has built. We
            try our best to give back where we can by supporting organisations based in harm reduction, sex work, and
            education. Since the beginning of 2020, and despite COVID-19, we have been able to help financially and
            technically support{' '}
            <a href="https://assemblyfour.com/community-support" target="_blank" rel="noreferrer">over 20 organisations</a>.
          </p>
        ),
      },
      {
        q: 'Can I see your site policies?',
        body: (
          <>
            <p>Sure! The list below links you to each of the policies you need to agree to when using Tryst.link.</p>
            <ul>
              <li><a href="/privacy">Privacy Policy</a></li>
              <li><a href="/terms">Terms and Conditions</a></li>
              <li><a href="/advertising-policy">Advertising Policy</a></li>
              <li><a href="/code-of-conduct">Code of Conduct</a></li>
            </ul>
          </>
        ),
      },
      {
        q: 'I messaged you on socials and no one has replied!',
        body: (
          <p>
            We do not monitor our DMs on socials as we are still a small team who prefer to manage all support tickets via the
            one channel. The support team are available Monday–Friday 10am–6pm AEST via our support centre and should reply
            within 3 business days.
          </p>
        ),
        cta: { label: 'Ask for help', href: 'https://app.tryst.link/support/new', external: true },
      },
    ],
  },
  {
    title: 'Profile',
    cards: [
      {
        q: "I've just signed up, how long will it take for my profile to be online?",
        body: <p>We aim to review profile and photo submissions within 3 business days.</p>,
        cta: { label: 'How long will it take for my profile to be online?', href: 'https://help.tryst.link/en-gb/23/103', external: true },
      },
      {
        q: "I can't find my profile?!",
        body: (
          <>
            <p>
              If your profile has been approved and you have received an email from us, congratulations! Your profile is now
              live on Tryst. If you can't find your profile while scrolling through Tryst, here are a few things to check.
            </p>
            <ul>
              <li>Your profile meets the <a href="https://help.tryst.link/en-gb/23/102" target="_blank" rel="noreferrer">minimum requirements</a>, including at least 3 approved photos.</li>
              <li>You are searching in the correct location. You will only appear in your home location and in locations you are travelling to if it is within 30 days of an active tour.</li>
              <li>Your "caters to" is filled out with the correct genders. You won't show up in search results at all if you haven't filled out this section of your profile.</li>
            </ul>
            <p>If you still can't find your profile, please send us an email via the support field on your dashboard and we can have a closer look.</p>
          </>
        ),
        cta: { label: "I can't find my profile", href: 'https://help.tryst.link/en-gb/23/104', external: true },
      },
      {
        q: "My profile hasn't been approved or verified. Help!",
        body: (
          <>
            <p>
              We review each profile manually. All review is done by a team which includes current and former sex workers. You
              can help us approve your profile more quickly by checking your dashboard to make sure you have provided
              everything we need. Keep an eye on your email inbox (and check your spam and other folders just in case) — we'll
              be in touch if there are any issues with your profile.
            </p>
            <p>
              Please also make sure you have met the minimum requirements before submitting your profile. Your profile will
              not be approved without about text or at least 3 photos which meet our{' '}
              <a href="https://help.tryst.link/en-gb/24/93" target="_blank" rel="noreferrer">photo guidelines</a>.
            </p>
          </>
        ),
        cta: { label: "My profile hasn't been approved or verified. Help!", href: 'https://help.tryst.link/en-gb/18/75', external: true },
      },
      {
        q: "I don't want my profile on Tryst anymore. Is there a way to delete it?",
        body: (
          <p>
            You can hide your profile from the dashboard at any time for temporary removal. If you no longer want to have a
            Tryst profile at all, you can close your account.
          </p>
        ),
        cta: { label: 'How do I remove my profile from Tryst?', href: 'https://help.tryst.link/en-gb/23/105', external: true },
      },
      {
        q: 'How do I increase my exposure on Tryst?',
        body: (
          <p>
            Tryst works a little differently to most other ad platforms in that you don't have to fight for the top spot on
            the homepage to get exposure, nor do you have to pay for expensive bumps. If you'd like to know how to increase
            your exposure please check out a few of our blog articles where we talk about all things Tryst or check out this
            article on our support centre.
          </p>
        ),
        cta: { label: 'Increase my exposure on Tryst', href: 'https://help.tryst.link/en-gb/21/82', external: true },
      },
    ],
  },
  {
    title: 'Photos & Media',
    cards: [
      {
        q: "Can I use photos which aren't of me but look like me?",
        body: (
          <p>No. All photos uploaded to your profile on Tryst absolutely must be of you and you must have the rights to use those images.</p>
        ),
        cta: { label: 'Tryst Photo Guidelines', href: 'https://help.tryst.link/en-gb/24/93', external: true },
      },
      {
        q: 'Do you have photo requirements?',
        body: (
          <>
            <p>Yes. Whilst your images don't need to be professionally taken, they do need to be of high quality.</p>
            <p>Please ensure your photos are:</p>
            <ul>
              <li>High resolution, and not blurry or difficult to make out.</li>
              <li>Have no watermarks, including watermarks by the photographer trying to advertise their business.</li>
              <li>Have no contact or other text on them. There is space for this on your profile.</li>
            </ul>
          </>
        ),
        cta: { label: 'Tryst Photo Guidelines', href: 'https://help.tryst.link/en-gb/24/93', external: true },
      },
    ],
  },
  {
    title: 'Payments',
    cards: [
      {
        q: 'How do I know when my trial is up and how do I pay?',
        body: (
          <p>
            We will send you an email when your free trial is about to run out. From there you can choose to stay on lite
            (free) or upgrade to one of <a href="/memberships">our other plans</a> with access to more features and exposure.
          </p>
        ),
        cta: { label: 'Manage your plan', href: 'https://help.tryst.link/en-gb/22/86', external: true },
      },
      {
        q: 'What payment types do you accept?',
        body: <p>We support a wide range of credit and debit card providers from around the world as well as Bitcoin.</p>,
        cta: { label: 'More information about payment methods', href: 'https://help.tryst.link/en-gb/22/87', external: true },
      },
    ],
  },
]

function FaqPage({ go }: { go: (path: string) => void }) {
  const nav = (path: string) => (e: ReactMouseEvent) => {
    e.preventDefault()
    go(path)
  }
  return (
    <section className="trystfaq">
      <div className="trystfaq__hero">
        <div className="trystfaq__container">
          <div className="trystfaq__hero-row">
            <h1>Frequently Asked Questions</h1>
          </div>
        </div>
      </div>

      {FAQ_SECTIONS.map((section, i) => (
        <div key={section.title} className={`trystfaq__band${i % 2 === 1 ? ' trystfaq__band--tint' : ''}`}>
          <div className="trystfaq__container">
            <h2 className="trystfaq__section-title">{section.title}</h2>
            <div className="trystfaq__grid">
              {section.cards.map(card => (
                <article key={card.q} className="trystfaq__card">
                  <h3>{card.q}</h3>
                  <div className="trystfaq__body">{card.body}</div>
                  {card.cta && (
                    <p className="trystfaq__cta">
                      {card.cta.external ? (
                        <a href={card.cta.href} target="_blank" rel="noreferrer">{card.cta.label}</a>
                      ) : (
                        <a href={card.cta.href} onClick={nav(card.cta.href)}>{card.cta.label}</a>
                      )}
                    </p>
                  )}
                </article>
              ))}
            </div>
          </div>
        </div>
      ))}

      <div className="trystfaq__band trystfaq__band--still">
        <div className="trystfaq__container">
          <h2 className="trystfaq__section-title">Still got a question?</h2>
          <p className="trystfaq__still-text">
            We've popped together an extensive support centre to answer all your Tryst.link related questions. We also have a
            dedicated local support team who can help you out via the ask for help button in the knowledge base.
          </p>
          <div className="trystfaq__buttons">
            <a className="trystfaq__btn" href="https://help.tryst.link" target="_blank" rel="noreferrer">Tryst Support Centre</a>
            <a className="trystfaq__btn" href="https://app.tryst.link/support/new" target="_blank" rel="noreferrer">Ask for help</a>
          </div>
        </div>
      </div>

      <div className="trystfaq__artwork">
        <div className="trystfaq__artwork-image" aria-hidden="true" />
        <p className="trystfaq__artwork-credit">
          Artwork by <a href="https://www.exoticcancer.com" target="_blank" rel="noreferrer">Exotic Cancer</a>
        </p>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* Knowledge Base (/en-gb)                                             */
/* ------------------------------------------------------------------ */
const KB_SECTIONS = [
  { title: 'Providers', href: '/en-gb/12-providers', icon: '' /* user */ },
  { title: 'Clients', href: '/en-gb/13-clients', icon: '' /* users */ },
  { title: 'FAQ', href: '/en-gb/14-faq', icon: '' /* question-circle */ },
  { title: 'Account Security', href: '/en-gb/25-account-security', icon: '' /* lock */ },
]

function KbPage({ go }: { go: (path: string) => void }) {
  const nav = (path: string) => (e: ReactMouseEvent) => {
    e.preventDefault()
    go(path)
  }
  const [langOpen, setLangOpen] = useState(false)
  const [query, setQuery] = useState('')
  return (
    <div className="kb">
      <header className="kb__header">
        <div className="kb__container">
          <span className="kb__logo">
            <a href="/en-gb" onClick={nav('/en-gb')}>
              <img
                src="https://discovery.tryst.a4cdn.org/packs/static/images/logo-dark-8e6535aacea5e45e9daa.svg"
                alt="Tryst.link"
              />
            </a>
          </span>
          <nav className="kb__menu">
            <a className="kb__menu-item" href="/" onClick={nav('/')}>Back to Tryst.link</a>
            <a className="kb__menu-item" href="/en-gb" onClick={nav('/en-gb')}>Support Centre Home</a>
            <a className="kb__menu-item" href="https://app.tryst.link/support/new" target="_blank" rel="noreferrer">Ask for help</a>
          </nav>
        </div>
        <div className="kb__container">
          <div className="kb__search">
            <div className="kb__search-field">
              <svg className="kb__search-icon" viewBox="0 0 20 20" aria-hidden="true">
                <path fill="currentColor" d="M8.5 3a5.5 5.5 0 0 1 4.383 8.823l4.147 4.147-1.06 1.06-4.147-4.147A5.5 5.5 0 1 1 8.5 3Zm0 1.5a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z" />
              </svg>
              <input
                type="search"
                className="kb__search-input"
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder="How can we help you? Search for an answer or a topic…"
              />
            </div>
          </div>
        </div>
      </header>

      <main className="kb__main">
        <div className="kb__container">
          <ul className="kb__sections">
            {KB_SECTIONS.map(s => (
              <li key={s.href} className="kb__section">
                <a href={s.href} onClick={nav(s.href)}>
                  <span className="kb__section-inner">
                    <i className="kb__section-icon" aria-hidden="true">{s.icon}</i>
                    <span className="kb__section-title">{s.title}</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </main>

      <footer className="kb__footer">
        <div className="kb__container">
          <div className="kb__footer-menu">
            <div className="kb__copyright">© Assembly Four</div>
            <nav className="kb__menu">
              <a className="kb__menu-item" href="/" onClick={nav('/')}>Tryst.link</a>
              <a className="kb__menu-item" href="/en-gb" onClick={nav('/en-gb')}>Support Centre</a>
              <a className="kb__menu-item" href="https://app.tryst.link/support/new" target="_blank" rel="noreferrer">Ask for help</a>
            </nav>
            <div className="kb__lang">
              <button
                type="button"
                className="kb__lang-btn"
                aria-expanded={langOpen}
                onClick={() => setLangOpen(v => !v)}
              >
                English (United Kingdom)
                <svg className="kb__lang-caret" viewBox="0 0 10 6" aria-hidden="true">
                  <path fill="currentColor" d="M0 0l5 6 5-6z" />
                </svg>
              </button>
              {langOpen && (
                <ul className="kb__lang-menu" role="menu">
                  <li className="kb__lang-item kb__lang-item--selected">
                    <a href="/en-gb" onClick={nav('/en-gb')}>
                      <span className="kb__lang-check" aria-hidden="true">✓</span>
                      English (United Kingdom)
                    </a>
                  </li>
                </ul>
              )}
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Finding Tryst.link Online (/social)                                 */
/* ------------------------------------------------------------------ */
type SocialGroup = {
  label: string
  brand: 'x' | 'bluesky' | 'campsite' | 'mastodon' | 'reddit'
  hideLabel?: boolean
  icon: ReactNode
  accounts: { label: string; href: string }[]
}

const SOCIAL_GROUPS: SocialGroup[] = [
  {
    label: 'X',
    brand: 'x',
    hideLabel: true,
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" aria-hidden="true">
        <path fill="currentColor" d="M389.2 48h70.6L305.6 224.2 487 464H345L233.7 318.6 106.5 464H35.8L200.7 275.5 26.8 48H172.4L272.9 180.9 389.2 48zM364.4 421.8h39.1L151.1 88h-42L364.4 421.8z" />
      </svg>
    ),
    accounts: [
      { label: '@wearetryst', href: 'https://x.com/wearetryst' },
      { label: '@trystlink', href: 'https://x.com/trystlink' },
    ],
  },
  {
    label: 'Bluesky',
    brand: 'bluesky',
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" aria-hidden="true">
        <path fill="currentColor" d="M111.8 62.2C170.2 105.9 233 194.7 256 242.4c23-47.6 85.8-136.4 144.2-180.2c42.1-31.6 110.3-56 110.3 21.8c0 15.5-8.9 130.5-14.1 149.2C478.2 298 412 314.6 353.1 304.5c102.9 17.5 129.1 75.5 72.5 133.5c-107.4 110.2-154.3-27.6-166.3-62.9c-1.7-4.9-2.6-7.8-3.3-7.8s-1.6 3-3.3 7.8c-12 35.3-59 173.1-166.3 62.9c-56.5-58-30.4-116 72.5-133.5C100 314.6 33.8 298 15.7 233.1C10.4 214.4 1.5 99.4 1.5 83.9c0-77.8 68.2-53.4 110.3-21.8z" />
      </svg>
    ),
    accounts: [{ label: 'tryst.link', href: 'https://bsky.app/profile/tryst.link' }],
  },
  {
    label: 'Campsite',
    brand: 'campsite',
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 576 512" aria-hidden="true">
        <path fill="currentColor" d="M377 52c11-13.8 8.8-33.9-5-45s-33.9-8.8-45 5L288 60.8 249 12c-11-13.8-31.2-16-45-5s-16 31.2-5 45l48 60L12.3 405.4C4.3 415.4 0 427.7 0 440.4L0 464c0 26.5 21.5 48 48 48l240 0 240 0c26.5 0 48-21.5 48-48l0-23.6c0-12.7-4.3-25.1-12.3-35L329 112l48-60zM288 448l-119.5 0L288 291.7 407.5 448 288 448z" />
      </svg>
    ),
    accounts: [{ label: 'trystlink', href: 'https://campsite.bio/trystlink' }],
  },
  {
    label: 'Mastodon',
    brand: 'mastodon',
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 448 512" aria-hidden="true">
        <path fill="currentColor" d="M433 179.11c0-97.2-63.71-125.7-63.71-125.7-62.52-28.7-228.56-28.4-290.48 0 0 0-63.72 28.5-63.72 125.7 0 115.7-6.6 259.4 105.63 289.1 40.51 10.7 75.32 13 103.33 11.4 50.81-2.8 79.32-18.1 79.32-18.1l-1.7-36.9s-36.31 11.4-77.12 10.1c-40.41-1.4-83-4.4-89.63-54a102.54 102.54 0 0 1-.9-13.9c85.63 20.9 158.65 9.1 178.75 6.7 56.12-6.7 105-41.3 111.23-72.9 9.8-49.8 9-121.5 9-121.5zm-75.12 125.2h-46.63v-114.2c0-49.7-64-51.6-64 6.9v62.5h-46.33V197c0-58.5-64-56.6-64-6.9v114.2H90.19c0-122.1-5.2-147.9 18.41-175 25.9-28.9 79.82-30.8 103.83 6.1l11.6 19.5 11.6-19.5c24.11-37.1 78.12-34.8 103.83-6.1 23.71 27.3 18.4 53 18.4 175z" />
      </svg>
    ),
    accounts: [{ label: '@trystlink', href: 'https://mastodon.social/@trystlink' }],
  },
  {
    label: 'Reddit',
    brand: 'reddit',
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" aria-hidden="true">
        <path fill="currentColor" d="M0 256C0 114.6 114.6 0 256 0S512 114.6 512 256s-114.6 256-256 256L37.1 512c-13.7 0-20.5-16.5-10.9-26.2L75 437C28.7 390.7 0 326.7 0 256zM349.6 153.6c23.6 0 42.7-19.1 42.7-42.7s-19.1-42.7-42.7-42.7c-20.6 0-37.8 14.6-41.8 34c-34.5 3.7-61.4 33-61.4 68.4v.2c-37.5 1.6-71.8 12.3-99 29.1c-10.1-7.8-22.8-12.5-36.5-12.5c-33 0-59.8 26.8-59.8 59.8c0 24 14.1 44.6 34.4 54.1c2 69.4 77.6 125.2 170.6 125.2s168.7-55.9 170.6-125.3c20.2-9.6 34.1-30.2 34.1-54c0-33-26.8-59.8-59.8-59.8c-13.7 0-26.3 4.6-36.4 12.4c-27.4-17-62.1-27.7-100-29.1v-.2c0-25.4 18.9-46.5 43.4-49.9c4.4 18.8 21.3 32.8 41.5 32.8zM177.1 246.9c16.7 0 29.5 17.6 28.5 39.3s-13.5 29.6-30.3 29.6s-31.4-8.8-30.4-30.5s15.4-38.3 32.1-38.3zm190.1 38.3c1 21.7-13.7 30.5-30.4 30.5s-29.3-7.9-30.3-29.6c-1-21.7 11.8-39.3 28.5-39.3s31.2 16.6 32.1 38.3zm-48.1 56.7c-10.3 24.6-34.6 41.9-63 41.9s-52.7-17.3-63-41.9c-1.2-2.9 .8-6.2 3.9-6.5c18.4-1.9 38.3-2.9 59.1-2.9s40.7 1 59.1 2.9c3.1 .3 5.1 3.6 3.9 6.5z" />
      </svg>
    ),
    accounts: [
      { label: 'Tryst_Support', href: 'https://www.reddit.com/user/Tryst_Support' },
      { label: 'TrystMaya', href: 'https://www.reddit.com/user/TrystMaya' },
      { label: 'ChrisAtTryst', href: 'https://www.reddit.com/user/ChrisAtTryst' },
    ],
  },
]

function SocialPage() {
  return (
    <section className="trystfaq">
      <div className="trystfaq__hero">
        <div className="trystfaq__container">
          <div className="trystfaq__hero-row">
            <h1>Finding Tryst.link Online</h1>
          </div>
        </div>
      </div>

      <div className="trystfaq__band">
        <div className="trystfaq__container">
          <div className="trystfaq__social-intro">
            <h2>Finding Tryst.link on Social Media</h2>
            <p>You can find Tryst.link on some popular social media platforms. All of the accounts we use are listed below. If a profile isn't listed here, it isn't an official Tryst.link account.</p>
            <p>You can find our status page at <a href="https://tryststatus.link" target="_blank" rel="noreferrer">tryststatus.link</a> with updates directly from our teams.</p>
          </div>
        </div>
      </div>

      <div className="trystfaq__band trystfaq__band--tint">
        <div className="trystfaq__container">
          <div className="trystfaq__social-row">
            {SOCIAL_GROUPS.slice(0, 2).map(group => (
              <div key={group.label} className="trystfaq__social-cell">
                <h2 className="trystfaq__social-title">
                  <span className="trystfaq__social-icon">{group.icon}</span>
                  {group.hideLabel ? (
                    <span className="visually-hidden">{group.label}</span>
                  ) : (
                    <span>{group.label}</span>
                  )}
                </h2>
                <ul className="trystfaq__social-list">
                  {group.accounts.map(a => (
                    <li key={a.href}>
                      <a
                        className={`trystfaq__social-btn trystfaq__social-btn--${group.brand}`}
                        href={a.href}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {a.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <div className="trystfaq__social-row trystfaq__social-row--three">
            {SOCIAL_GROUPS.slice(2).map(group => (
              <div key={group.label} className="trystfaq__social-cell">
                <h2 className="trystfaq__social-title">
                  <span className="trystfaq__social-icon">{group.icon}</span>
                  <span>{group.label}</span>
                </h2>
                <ul className="trystfaq__social-list">
                  {group.accounts.map(a => (
                    <li key={a.href}>
                      <a
                        className={`trystfaq__social-btn trystfaq__social-btn--${group.brand}`}
                        href={a.href}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {a.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="trystfaq__band">
        <div className="trystfaq__container">
          <div className="trystfaq__social-help">
            <div>
              <h2>Need help with an issue?</h2>
              <p>While we love hearing from you on social media platforms, we can't offer effective support there. Please check out our Support Centre or reach out to us for assistance and we'd be happy to help!</p>
              <p className="trystfaq__social-help-cta">
                <a className="trystfaq__btn" href="https://help.tryst.link" target="_blank" rel="noreferrer">Support Centre</a>
                <a className="trystfaq__btn trystfaq__btn--outline" href="https://app.tryst.link/support/new" target="_blank" rel="noreferrer">Ask for help</a>
              </p>
            </div>
            <div>
              <h2>Ensuring your safety online</h2>
              <p>We will never ask you for your password in any location and will never ask for verification or billing information via our social media channels. Never share your password with anyone.</p>
              <p className="trystfaq__social-help-cta">
                <a className="trystfaq__btn" href="https://help.tryst.link/en-gb/25" target="_blank" rel="noreferrer">Security tips on our Support Centre</a>
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="trystfaq__band trystfaq__band--tint">
        <div className="trystfaq__container">
          <div className="trystfaq__social-intro trystfaq__social-intro--center">
            <h2>Found an account impersonating Tryst.link?</h2>
            <p>If you've come across an account impersonating Tryst.link, please let us know so we can try and ensure it isn't used nefariously. If the account isn't listed on this page then it isn't Tryst.link.</p>
            <p className="trystfaq__social-help-cta trystfaq__social-help-cta--center">
              <a className="trystfaq__btn" href="https://app.tryst.link/support/new" target="_blank" rel="noreferrer">Report a fake account</a>
            </p>
          </div>
        </div>
      </div>

      <div className="trystfaq__artwork">
        <div className="trystfaq__artwork-image" aria-hidden="true" />
        <p className="trystfaq__artwork-credit">
          Artwork by <a href="https://www.exoticcancer.com" target="_blank" rel="noreferrer">Exotic Cancer</a>
        </p>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* Join Tryst.link (/sign_up)                                          */
/* ------------------------------------------------------------------ */
const SIGNUP_HERO_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 548.8 510.67" aria-hidden="true"><defs><style>.cls-1{fill:#dd1a1e;}.cls-2{fill:#8bbeea;}.cls-3{fill:#010f3a;}.cls-4{fill:#73a6d2;}.cls-5{fill:#010e3a;}.cls-6{fill:#ad0001;}.cls-7{fill:#ae0101;}.cls-8{fill:#8cbfea;}.cls-9{fill:#3e6d9d;}.cls-10{fill:#ad0102;}.cls-11{fill:#fc78ac;}.cls-12{fill:#02113c;}.cls-13{fill:#02204a;}.cls-14{fill:#465070;}.cls-15{fill:#394466;}.cls-16{fill:#8abde9;}.cls-17{fill:#e9e4e4;}.cls-18{fill:#e8e8e9;}.cls-19{fill:#e6e7e7;}.cls-20{fill:#d82227;}.cls-21{fill:#090c0f;}.cls-22{fill:#030508;}.cls-23{fill:#0a3d68;}.cls-24{fill:#0c1a43;}.cls-25{fill:#daccc5;}.cls-26{fill:#d0c2bd;}</style></defs><path class="cls-1" d="M320.07,151.94c3-.48,4.1,1.86,5.46,3.72,9.34,12.79,16.37,27,24.42,40.53,4.32,7.26,8.68,14.56,14.2,21,8,9.29,18.73,14.32,30.07,18.23.9.31,1.76.72,2.64,1.09-2.38.57-3,1.89-1.76,4.07,1.52,2.72,4,4.35,6.64,5.81,7,3.89,14.75,5.94,22.23,8.62a23.61,23.61,0,0,1,10.89,7.71c3.74,4.75,5.56,10.3,7.73,15.74,1.77,4.47,4.47,8.27,8.92,10.1,3.8,1.57,8,2.28,12,3.4a1.13,1.13,0,0,0,1.55-.64c2.5,1.47,5.18,2.3,5.43,6.28.22,3.53,3.75,5,6.89,6.18a43.94,43.94,0,0,0,23.17,1.92c3.27-.56,5.63-2.76,8.31-4.39a2.16,2.16,0,0,0,1-2.14c-.48-2.57,1.13-2.67,2.9-2.7.66,2.33,1.33,4.66,2,7-.41.47-1,.88-1.19,1.43-1.09,3.13-3.72,4.18-6.52,5.15-8.38,2.91-16.84,2.68-25.36.82a18.57,18.57,0,0,0-5.35-.73c-3.73.27-5.32,2.63-3.61,5.88a14.46,14.46,0,0,0,3.38,4.84c8.55,6.86,18.36,11.49,28.2,16.11,5.64,2.65,11.58,4.66,17,7.82,3.92,2.28,7.43,5.14,11.23,7.58a19.79,19.79,0,0,1,8,9.63c2,5.11,1.79,10.47,2.26,15.74a55.57,55.57,0,0,1-1.12,17c-.8,3.6-.13,7.21-.68,10.81a114.67,114.67,0,0,1-4.75,18.07,8.25,8.25,0,0,0,.27,6.54c1.77,3.62,1.08,5.72-1.66,7.15-7.86,4.08-14.36,10-20.8,15.93-2.44,2.26-4.92,4.5-7.25,6.87-3.22,3.27-7.48,5.34-10.29,9-2.65-3.64-5.48-7.06-10.15-8.19-.41-1.6.9-2.47,1.61-3.53,4.5-6.62,8.77-13.52,13.8-19.62,5.82-7.06,5.21-13.9,3-21.51a6.71,6.71,0,0,1-.1-1.35,6.4,6.4,0,0,1-.54-3.45c.14-11.1,3.8-21.63,5.29-32.51.1-.73,1.33-1.76-.12-2.27-1.16-.41-1.46.75-1.9,1.52-3.47,6.08-7.4,11.83-12.57,16.59-2.86,2.63-6.19,4.75-8.95,7.46C479.11,408.92,471,413,462,415.62c-6.2,1.82-12.41,1.61-18.75.3-8.25-1.71-14.8-5.23-17.66-13.72-.55-1.63-1.57-3.21-3.41-3-2,.25-2.58,2-2.51,3.94.26,6.58,1.68,12.68,7,17.23,2.6,2.24,5.18,4.51,8,6.49,5.34,3.79,6.16,10.36,2.29,15.65s-8.55,9.24-13.62,13.07c-8.14,6.15-16.67,11.42-26.67,14-7.45,1.92-14.92,3.7-22.67,3.42-5.32-.19-10.65-.53-15.94-1.13-4.28-.49-8.61-.77-12.75-2.36a8.8,8.8,0,0,0-6.38.38,45.69,45.69,0,0,1-2.14-4.59c-2.08-5.61-2.78-11.54-4.23-17.29-3.06-12.12-8.16-23.07-17.07-32a3.37,3.37,0,0,0-1.47-3.06,29.15,29.15,0,0,0-12.08-5.79l.05,0c-.24-.55-.69-.58-1.19-.51l.07,0c-.35-.83-1-.64-1.68-.56l0,0c-.35-.88-1.09-.64-1.76-.63-2.89-.51-.61-1.75-.14-2.18a20.49,20.49,0,0,0,4.22-5.19c4.59-8.06,6.32-17.27,10.55-25.47,3.65-7.06,6.7-14.51,12.25-20.35,4.51-4.74,9.27-9.38,16.29-10.27,2.89-.89,5.83-.42,8.58.28,6.11,1.55,11.44-.22,16.5-3.29a18.1,18.1,0,0,0,7.69-10.39c3.09-9.87,8-18.5,16.32-24.88a32.59,32.59,0,0,1,12-5.7c1.33-.18,2.67-.37,4-.53,3.23-.39,6-1.71,7.48-4.69,1.58-3.16,1.08-6.24-1.09-9.13A46.23,46.23,0,0,0,388.27,267c-7.43-2.32-15-4.33-22.19-7.24a66.55,66.55,0,0,1-30.8-24.53c-5.24-7.72-10.28-15.49-13.07-24.58-2.91-9.51-5.83-19-9.13-28.41-2.22-6.33-4.1-12.75-7.71-18.49-.92-1.46-1.72-3-3.52-3.59.18-.4.25-.91.54-1.17A28.15,28.15,0,0,1,320.07,151.94Zm82.6,212.26c7.91-.58,15.07-2.15,18.58-10.36,1.15-2.67.4-4.64-2.11-6.14-6.12-3.64-11.75-2.14-17.31,1.33-6.35,4-11.19,2.74-17.56-2.21a24,24,0,0,1-6.09-7.9c-.38-.71-.85-1.52-1.79-1.46-1.2.08-.92,1.23-1.05,1.92-.79,3.93-.78,7.84,1.87,11.11A36.65,36.65,0,0,0,402.67,364.2ZM379.88,331a24.65,24.65,0,0,0,0,2.72,3.75,3.75,0,0,0,4.06,3.16c1.92-.39,2.6-1.67,2.35-3.61a11.23,11.23,0,0,1,0-3.52c1.36-7.16,5.24-12.26,12.22-11.41,3,.37,5.2-1.28,7-3.4a5.26,5.26,0,0,0,.87-6.08c-.93-1.86-2.77-2.29-4.78-2.5-2.54-.28-4.36,1.24-6.24,2.29C386.67,313.51,380,320,379.88,331ZM515.2,431.61c-1.77-.29-3.77.81-5.39,2.45a129.52,129.52,0,0,0-11,13.11c-1,1.3-1.4,3.3-.31,4.6s2.6-.22,3.88-.61a6.08,6.08,0,0,0,1.58-1,47.52,47.52,0,0,0,7.17-7c2.15-2.43,4.51-4.62,8.13-3.89,1.41.28,2.87.4,4.23.77a2.74,2.74,0,0,0,3.31-1.09,3.07,3.07,0,0,0-.31-3.59,7.45,7.45,0,0,0-4.92-3.1C519.73,431.89,517.81,431.84,515.2,431.61Zm-89.27-38.7c.2,1,.47,2.39.8,3.8.43,1.83,1,3.57,3.44,3.3a4.52,4.52,0,0,0,4.22-4.33,32.19,32.19,0,0,0,0-5.64c-.19-2,2.34-6.3,3.89-6.25,3.09.1,4.26-2,5.54-4.09a3.74,3.74,0,0,0-.28-4.57c-1.11-1.34-2.76-1.32-4.27-.85C432,376.56,425.81,385,425.93,392.91Zm-9.69-85.72c2.86-.23,5.7-.4,7.74-3,1-1.24,1.36-2.32.29-3.59s-2.06-1-3.28-.1a7.37,7.37,0,0,1-6.58,1.5,4.32,4.32,0,0,0-1.86.2,2.06,2.06,0,0,0-1.88,2,2.14,2.14,0,0,0,1.58,2.26A10.77,10.77,0,0,0,416.24,307.19Z" transform="translate(-54.91 -95.93)"/><path class="cls-2" d="M103.52,533.57c3.33-4.49,6.77-8.91,10-13.49,8.1-11.54,17.21-22.34,25.11-34a87.25,87.25,0,0,1,8.66-10.46c9.2-9.9,18.44-19.77,29.21-28a3,3,0,0,0,1.2-2.78c-.12-7.79.46-15.58.68-23.36s1.43-15.29,2.16-22.93c.63-6.66,1.43-13.31,1.9-20a145.94,145.94,0,0,1,5.35-28.41c1.89-6.9,3.06-13.93,4.32-20.93,2.68-14.88,11.07-26.91,18.49-39.55,4.64-7.91,11.33-12,19.74-13.76A34.64,34.64,0,0,1,255.71,280c13.12,7.71,26.12,15.63,38.72,24.16A49.39,49.39,0,0,1,307,316a7.56,7.56,0,0,1-1.35,0c-3.49-.77-4.1-.18-4.27,3.36-.15,3,1.42,5.12,3,7.38,2,3,4.78,5.5,6.16,8.86,2.59,6.27,2.88,13.06,3.32,19.66.62,9.35-1.92,17.85-9.2,24.45-2.83,2.57-6.58,2.36-8.73-.72-2.64-3.78-5.05-7.77-8.08-11.21-5.5-6.25-10.5-12.88-15.76-19.32-6.29-7.71-12.87-15.07-22.16-19.45-5.45-2.57-14.23.23-16,6.22a23.27,23.27,0,0,0-1.1,9.64c.69,5.27,1.77,10.48,2.49,15.74.84,6.2,2.59,12.22,1.95,18.69-1,10.41-5.55,19.23-11.53,27.38a66.62,66.62,0,0,1-11.38,12.65c-.47.39-1.44.87-.78,1.71.42.54,1.18.24,1.77,0,1.4-.63,2.79-1.29,4.21-1.9,4.38-1.91,9.12-2.95,13.27-5.44,7.85-1.95,15.45-4.81,23.43-6.27,5.18-.95,10.33-2,15.49-3,3.48,0,6.93.31,10.4.49,4.24.22,8.5.05,12.75.05a27.3,27.3,0,0,0-8.69,3.49c-2.14,1.25-2,2.68-1.05,4.54.81,1.67,2.56,2.21,3.76,3.4-5.49.54-11,1.39-16.46,1.56a224.22,224.22,0,0,0-41.07,5c-6.63,1.44-13.32,2.79-19.24,6.23a71.93,71.93,0,0,0-21.63,19.48,18.28,18.28,0,0,0-4.08,10.71c-.07,3.28,1.83,4.61,4.92,3.64a8.11,8.11,0,0,0,4.39-3c2.85-4.06,5.73-8.09,8.6-12.14A33.09,33.09,0,0,1,224,434.39a284,284,0,0,1,29.72-5.91c7.41-1,14.65-2.91,22.24-3,4.6-.07,9.26.13,13.84-.44a30.21,30.21,0,0,1,10.52.15c.89,3.11,1.89,6.2,2.64,9.35,1.55,6.48.5,12.57-4.23,17.38-4.55,4.62-10.27,7.6-16.31,10.09-7.32,3-14.79,5-22.73,4.5a143.9,143.9,0,0,0-19.48,0c-3,.22-6,.75-8.47,2.52-3.72,2.71-7.59,5.28-10.62,8.82a139.48,139.48,0,0,1-15.73,15.3,154.78,154.78,0,0,1-27,18.59c-4.78,2.59-10.19,4-14.57,7.19-9.41,6.76-19,13.33-27.57,21.22a128.35,128.35,0,0,0-10.64,11.52c-1.82,2.13-2.94,4.85-4.34,7.33-.09.16.15.5.23.75-2.24,2.24-4.34,4.66-7.35,5.9-5,2.06-10,4.23-15.15,6s-10.3,4.47-16,5.11c-.79.09-1.79.56-2.31-.16s.28-1.53.6-2.24c2.83-6.34,5.7-12.65,8.56-19,.9-1.35,1.85-2.66,2.68-4,3.34-5.65,7.79-10.61,10.38-16.73l-.06.07C103.64,534.57,103.46,534,103.52,533.57ZM290.64,319.35c1.47.18,2.48,0,3-1.27.93-2.54.94-5-.94-7.12a27.35,27.35,0,0,0-5.6-5.14c-7.93-5.08-15.49-10.67-23-16.34S249,278.43,239.2,277.62a10,10,0,0,0-2.68-.09,57.71,57.71,0,0,0-10.12,2.94c-3.93,1.43-6.82,4-9.44,7.08-2,2.28-2.29,5.59-.93,7.28,1.86,2.32,4,2.72,7.33,1.39a22.53,22.53,0,0,0,5.2-3.43c2.76-2.13,5.73-4,9.36-3.8,7.86.53,14.63,4.24,20.69,8.76,7.3,5.45,14.32,11.31,21.79,16.55C283.57,316.53,286.52,319.6,290.64,319.35Zm-78.32-8.27c-.26-.83-.16-2.15-1.47-2.46a3.66,3.66,0,0,0-3.95,1.15,32.71,32.71,0,0,0-5.75,13.3,2.9,2.9,0,0,0,1.61,3.17,3.16,3.16,0,0,0,3.71-.8C210.47,321.54,211.78,316.57,212.32,311.08ZM178.23,473.43c.06-2.79-1.23-3.22-3-2.87A8.23,8.23,0,0,0,169,478.1c0,2,1.48,3,3.54,2.38C174.93,479.77,178.24,475.3,178.23,473.43Z" transform="translate(-54.91 -95.93)"/><path class="cls-3" d="M407.1,239c-2.75-3.73-2.11-8.11-2.05-12.25.13-8.6,2.14-16.8,7-24,4.74-7,11-12,19.8-12.66,3-.23,6.14-.42,8.66,1.88,0,.36-.09.72-.15,1.08-1,5.73.53,9.81,4.71,12.06,5.42,2.93,9.46,3.2,13.83-1.78a9.84,9.84,0,0,1,1.22-1,2.87,2.87,0,0,1,.46.39c3.75,5.19,9.35,6.6,14.67,3.7,4.78-2.61,8.8-11.6,6.55-15.89-4-7.67-12.1-11.13-19.84-4.09-1.27,1.16-2,1.9-2.54-.4a14.5,14.5,0,0,0,1.21-2.39c3.52-12.28,12.3-19.45,23.57-24.08,26.31-10.81,62.3-.82,78.2,21.61,2.24,3.17,3.79,6.77,6.4,9.72,1.24,1.39,1.15,3.33,1,5.18-.64,6.85.28,8.45,6.43,11.48,5.24,2.6,10.51,5.14,15.73,7.78,8.71,4.41,12.49,11.2,11.64,21.25a34.75,34.75,0,0,1-3.65,13.75,37.74,37.74,0,0,1-6.23,8.06,39.65,39.65,0,0,0-7.14,9.5c-3.73,7.42-2,13.66,3.22,19.61a40.78,40.78,0,0,1,9.81,22.75,14.57,14.57,0,0,1-2.27,10.38c-.64-.4-.3-.91-.19-1.43a18.53,18.53,0,0,0-10.15-21c-3.23-1.58-6.79-2.48-10.21-3.66a10.65,10.65,0,0,1-7.33-10c0-3.27,0-6.54.11-9.8a8.64,8.64,0,0,0-2.92-6.79,23.94,23.94,0,0,0-9.15-5.67A10.63,10.63,0,0,1,550,249.94c.37-2.32.9-4.61,1.33-6.92,1-5.24,1.11-10.54-1.3-15.36-6.24-12.48-17.79-21.2-34-17-5.71,1.49-11.12,1-15.84-3a20.07,20.07,0,0,0-9.18-4.48c-1.94-.38-3.91-.52-4.21,2.28a5.6,5.6,0,0,1-1,.41q-21.84,4.41-32.89,23.75c-2.05,3.57-3,7.53-3.91,11.38-1.14,4.69-2.83,9.45-1.88,14.45a26.1,26.1,0,0,1,.37,6.24,3.45,3.45,0,0,1-.6-.54c-7-10.4-17-16.06-28.92-19C414.28,241.33,410.41,241,407.1,239Z" transform="translate(-54.91 -95.93)"/><path class="cls-4" d="M232.78,413.65c-4.15,2.49-8.89,3.53-13.27,5.44-1.42.61-2.81,1.27-4.21,1.9-.59.27-1.35.57-1.77,0-.66-.84.31-1.32.78-1.71a66.62,66.62,0,0,0,11.38-12.65c6-8.15,10.49-17,11.53-27.38.64-6.47-1.11-12.49-1.95-18.69-.72-5.26-1.8-10.47-2.49-15.74a23.27,23.27,0,0,1,1.1-9.64c1.76-6,10.54-8.79,16-6.22,9.29,4.38,15.87,11.74,22.16,19.45,5.26,6.44,10.26,13.07,15.76,19.32,3,3.44,5.44,7.43,8.08,11.21,2.15,3.08,5.9,3.29,8.73.72,7.28-6.6,9.82-15.1,9.2-24.45-.44-6.6-.73-13.39-3.32-19.66-1.38-3.36-4.13-5.88-6.16-8.86-1.54-2.26-3.11-4.39-3-7.38.17-3.54.78-4.13,4.27-3.36a7.56,7.56,0,0,0,1.35,0c7.36,4,13.66,9.37,20.1,14.6,3.78,3.06,7.67,6,11.48,9,.83.66,1.8,1.25,2,2.45-7,.89-11.78,5.53-16.29,10.27-5.55,5.84-8.6,13.29-12.25,20.35-4.23,8.2-6,17.41-10.55,25.47a20.49,20.49,0,0,1-4.22,5.19c-.47.43-2.75,1.67.14,2.18a2,2,0,0,0,1.76.63l0,0c.38.72,1.1.42,1.68.56l-.07,0c.21.61.76.42,1.19.51l-.05,0c4.54,2.91,9.47,5.24,13.55,8.85,8.91,9,14,19.91,17.07,32,1.45,5.75,2.15,11.68,4.23,17.29a47.94,47.94,0,0,0,2.13,4.59c.85,3.12,2.73,5.63,4.76,8.06,1.67,2,3.48,3.91,4.2,6.52a4.12,4.12,0,0,1-3.53,2.19c-13.45,1.71-27,1.51-40.46.83-11-.56-21.95-.5-32.88-1.43-9-.77-18.3.22-27.14-2.79-2-.68-3.57-.11-5.2,1.5-6.77,6.71-14.43,12.38-21.85,18.33-11.51,9.23-24.79,15.73-36.87,24.08-7.62,5.26-16.08,9-24.17,13.4-1.74.95-3.53,1.83-5.3,2.74-8.25,4.24-16.28,8.87-24.14,13.79-.14.15-.28.3-.43.44h.08c-2-.39-2.7,1.91-4.39,2.19-.08-.25-.32-.59-.23-.75,1.4-2.48,2.52-5.2,4.34-7.33a128.35,128.35,0,0,1,10.64-11.52c8.59-7.89,18.16-14.46,27.57-21.22,4.38-3.15,9.79-4.6,14.57-7.19a154.78,154.78,0,0,0,27-18.59,139.48,139.48,0,0,0,15.73-15.3c3-3.54,6.9-6.11,10.62-8.82,2.44-1.77,5.43-2.3,8.47-2.52a143.9,143.9,0,0,1,19.48,0c7.94.49,15.41-1.49,22.73-4.5,6-2.49,11.76-5.47,16.31-10.09,4.73-4.81,5.78-10.9,4.23-17.38-.75-3.15-1.75-6.24-2.64-9.35,2.11-.4,4.26-.67,6.33-1.23,1.64-.45,2.47-1.6,1.37-3.29-2.09-3.23-8.22-5.61-12.17-5-2.3.37-4.6,1-7,.67-1.2-1.19-2.95-1.73-3.76-3.4-.91-1.86-1.09-3.29,1.05-4.54a27.3,27.3,0,0,1,8.69-3.49c-4.25,0-8.51.17-12.75-.05-3.47-.18-6.92-.49-10.4-.49-9.12-8.9-15.82-19.66-22.94-30.19a6.06,6.06,0,0,0-.23.58c-2.25,10.27-5,20.32-10.66,29.38C236,407.17,233.66,410.05,232.78,413.65Z" transform="translate(-54.91 -95.93)"/><path class="cls-5" d="M514.68,303.45c-.66-2.34-1.33-4.67-2-7a3.81,3.81,0,0,1,2.34-2.12,37.85,37.85,0,0,0,12.89-10.07,4,4,0,0,1,3.08-1.4c8-.19,15-7.56,15.12-15.8a9.45,9.45,0,0,0,5,1.21c7,0,8.27,1.43,7.6,8.4a5.43,5.43,0,0,1-.09.81,21.13,21.13,0,0,0,1.89,15.07c3.52,6.74,7.79,13.08,16.91,12.62a5.8,5.8,0,0,1,1.83.43c3.53,1.07,6,3.61,8.59,6s3,7.28,1.15,10.26c-4.64,7.38-5.25,14.82-.38,22.35a41.74,41.74,0,0,1,5.73,14.51c.15.73-.07,2,1.27,2.11-.94,7.78-3.94,14.3-11.13,18.28-6.81,3.77-13.87,6.47-21.88,5.15a9.33,9.33,0,0,1-2.74-1.08,134.92,134.92,0,0,0,.49-15.18A38.51,38.51,0,0,0,550.14,343c-4.32-4.76-9-9.22-12.9-14.35-4.11-5.41-7.87-11.1-12.38-16.21C521.85,309,519.41,304.94,514.68,303.45Z" transform="translate(-54.91 -95.93)"/><path class="cls-6" d="M514.68,303.45c4.73,1.49,7.17,5.58,10.18,9,4.51,5.11,8.27,10.8,12.38,16.21,3.9,5.13,8.58,9.59,12.9,14.35a38.51,38.51,0,0,1,10.17,25.05,134.92,134.92,0,0,1-.49,15.18c-1.3,2.43-.65,5.14-1.05,7.7-1.59,10.05-3.55,20-5.33,30-1.13,6.36-2,12.77-3.43,19.09a87.48,87.48,0,0,1-3.54,12.7c-1.12,2.86-4,4.71-6.27,6.69a156.2,156.2,0,0,1-26.32,18.32c-4.65,2.55-9.28,5.12-14.16,7.21a23.62,23.62,0,0,1-4.72,1,9.66,9.66,0,0,0,3.07-6.43c1.42-3.78.11-7.15-1.58-10.46,2.81-3.7,7.07-5.77,10.29-9,2.33-2.37,4.81-4.61,7.25-6.87,6.44-5.94,12.94-11.85,20.8-15.93,2.74-1.43,3.43-3.53,1.66-7.15a8.25,8.25,0,0,1-.27-6.54A114.67,114.67,0,0,0,541,405.54c.55-3.6-.12-7.21.68-10.81a55.57,55.57,0,0,0,1.12-17c-.47-5.27-.3-10.63-2.26-15.74a19.79,19.79,0,0,0-8-9.63c-3.8-2.44-7.31-5.3-11.23-7.58-5.43-3.16-11.37-5.17-17-7.82-9.84-4.62-19.65-9.25-28.2-16.11a14.46,14.46,0,0,1-3.38-4.84c-1.71-3.25-.12-5.61,3.61-5.88a18.57,18.57,0,0,1,5.35.73c8.52,1.86,17,2.09,25.36-.82,2.8-1,5.43-2,6.52-5.15C513.68,304.33,514.27,303.92,514.68,303.45Z" transform="translate(-54.91 -95.93)"/><path class="cls-7" d="M347.83,484.49c-.72-2.61-2.53-4.52-4.2-6.52-2-2.43-3.91-4.94-4.76-8.06a8.83,8.83,0,0,1,6.39-.38c4.14,1.59,8.47,1.87,12.75,2.36,5.29.6,10.62.94,15.94,1.13,7.75.28,15.22-1.5,22.67-3.42,10-2.58,18.53-7.85,26.67-14,5.07-3.83,9.83-7.89,13.62-13.07s3-11.86-2.29-15.65c-2.8-2-5.38-4.25-8-6.49-5.3-4.55-6.72-10.65-7-17.23-.07-1.9.48-3.69,2.51-3.94,1.84-.23,2.86,1.35,3.41,3,2.86,8.49,9.41,12,17.66,13.72,6.34,1.31,12.55,1.52,18.75-.3,9-2.63,17.12-6.7,23.9-13.34,2.76-2.71,6.09-4.83,8.95-7.46,5.17-4.76,9.1-10.51,12.57-16.59.44-.77.74-1.93,1.9-1.52,1.45.51.22,1.54.12,2.27-1.49,10.88-5.15,21.41-5.29,32.51a6.4,6.4,0,0,0,.54,3.45c-1.13-.55-1.71.43-2.3,1-6.42,6-14.15,9.55-22.26,12.53-7.73,2.84-14.44,7.39-20.81,12.56S448,452.7,442,458.17c-10.81,9.81-23.57,15.89-37.66,19.21-7.83,1.85-15.76,3.3-23.69,4.7A141.44,141.44,0,0,1,347.83,484.49Z" transform="translate(-54.91 -95.93)"/><path class="cls-7" d="M301.85,160.19c1.8.59,2.6,2.13,3.52,3.59,3.61,5.74,5.49,12.16,7.71,18.49,3.3,9.4,6.22,18.9,9.13,28.41,2.79,9.09,7.83,16.86,13.07,24.58a66.55,66.55,0,0,0,30.8,24.53c7.2,2.91,14.76,4.92,22.19,7.24a46.23,46.23,0,0,1,23.83,16.73c2.17,2.89,2.67,6,1.09,9.13-1.48,3-4.25,4.3-7.48,4.69-1.34.16-2.68.35-4,.53.05-1.2,0-2.07-1.59-2.5-10.5-2.88-19.7-8.49-29.13-13.72-13.54-7.51-24.1-18.51-34.87-29.19-6.56-6.51-12.74-13.7-17.12-21.93a120.41,120.41,0,0,1-12.81-36.24c-1.31-7.54-3.42-14.94-5.05-22.43-.69-3.2-1.87-6.31-1.78-9.66Z" transform="translate(-54.91 -95.93)"/><path class="cls-8" d="M301.85,160.19l-2.5,2.25a5.91,5.91,0,0,0-4-4.14c-4.88-1.47-7.88-5.09-10.18-9.3-3.66-6.7-7.28-13.36-13.18-18.49a22.89,22.89,0,0,1-3.76-5,3.51,3.51,0,0,1,.63-4.92c1.62-1.39,3.31-.68,4.62.63,1.86,1.85,3.53,3.89,5.35,5.79a14.5,14.5,0,0,0,2.32,1.87c.44.3,1.05.51,1.48,0s.11-1-.2-1.47a32,32,0,0,0-4.63-5.69,20,20,0,0,1-4.68-7.26c-.71-1.76-.39-3.24,1.23-4.25s3.36-1.07,4.6.63c2.35,3.21,4.57,6.51,6.89,9.75.76,1.06,1.71,3,2.85,2.32s-.4-2.33-.9-3.47c-1.88-4.32-3.88-8.59-5.8-12.9a7.33,7.33,0,0,1-.65-2.07c-.24-2-.23-3.88,1.66-5.12s3.45-.27,5,.74c2.69,1.72,3.93,4.47,5,7.26,1.47,3.7,2.75,7.48,4.16,11.22.24.65.5,1.68,1.28,1.58,1.14-.15.72-1.3.71-2-.07-4.84-1.69-9.41-2.5-14.12a8.71,8.71,0,0,1,.64-6.08c1.41-2.47,3.83-2.73,5.74-.49a14,14,0,0,1,2.61,5.34c1.56,5.42,1.81,11,2.75,16.58a12.47,12.47,0,0,0,1.63,4.3c.38.65.5,1.79,1.55,1.6s1-1.21,1.21-2c.54-1.63.91-3.34,1.6-4.9,1-2.22,2.41-4.14,5.06-4.46,4-.47,7.37,3.06,5.6,6.66-3.43,7-3.37,14.35-4.12,21.7a8.39,8.39,0,0,1-1.07,3.61,4.93,4.93,0,0,0,.13,6A28.15,28.15,0,0,0,302.39,159C302.1,159.28,302,159.79,301.85,160.19Z" transform="translate(-54.91 -95.93)"/><path class="cls-9" d="M595.57,360.88c-1.34-.13-1.12-1.38-1.27-2.11a41.74,41.74,0,0,0-5.73-14.51c-4.87-7.53-4.26-15,.38-22.35,1.87-3,1.33-7.87-1.15-10.26s-5.06-5-8.59-6a5.8,5.8,0,0,0-1.83-.43c-9.12.46-13.39-5.88-16.91-12.62a21.13,21.13,0,0,1-1.89-15.07,5.43,5.43,0,0,0,.09-.81c.67-7-.61-8.42-7.6-8.4a9.45,9.45,0,0,1-5-1.21q-2.21-1.68-4.43-3.34c-4.15-6.33-3-12.37.26-18.79,2.46-4.86,3-10.32-.43-15.21a23.8,23.8,0,0,0-13.06-9,3.73,3.73,0,0,0-3.55.52,7.16,7.16,0,0,0-1.61.17c-10,3.43-18.35-1.31-23.15-8.6-3.2-4.84-7.84-6.86-13.39-7.28.3-2.8,2.27-2.66,4.21-2.28a20.07,20.07,0,0,1,9.18,4.48c4.72,4,10.13,4.47,15.84,3,16.23-4.23,27.78,4.49,34,17,2.41,4.82,2.28,10.12,1.3,15.36-.43,2.31-1,4.6-1.33,6.92a10.63,10.63,0,0,0,7.51,12.18,23.94,23.94,0,0,1,9.15,5.67,8.64,8.64,0,0,1,2.92,6.79c-.13,3.26-.14,6.53-.11,9.8a10.65,10.65,0,0,0,7.33,10c3.42,1.18,7,2.08,10.21,3.66a18.53,18.53,0,0,1,10.15,21c-.11.52-.45,1,.19,1.43-1.61,3.62-4.23,6.62-6.15,10.07-2.15,3.84-1.78,7.5-.1,11.08a72.47,72.47,0,0,1,5,16.37A3.27,3.27,0,0,1,595.57,360.88Z" transform="translate(-54.91 -95.93)"/><path class="cls-2" d="M496.49,469.14c1.69,3.31,3,6.68,1.58,10.46a3.46,3.46,0,0,1-2.53-.81c-3.35-2.64-5.86-2.9-10.29.6-2.89,2.28-5.47,5-8.68,6.87a3.4,3.4,0,0,0-1.47,1.56c-.5,1.44-1.58,3.16.9,4-8.42,2.2-16.89,2.89-25.45.89a12.32,12.32,0,0,1-7.67-5.21c-2-2.91-2.08-5.17.69-7.43,11.17-9.13,23-17.09,38.1-17.82a11.65,11.65,0,0,0,4.67-1.26C491,462.08,493.84,465.5,496.49,469.14Z" transform="translate(-54.91 -95.93)"/><path class="cls-10" d="M407.1,239c3.31,2.09,7.18,2.38,10.84,3.27,11.9,2.92,21.95,8.58,28.92,19a3,3,0,0,0,.6.53c.16.52.34,1,.47,1.55,2.86,11.07,6.68,21.55,17.09,28a1.13,1.13,0,0,1-1.55.64c-4-1.12-8.16-1.83-12-3.4-4.45-1.83-7.15-5.63-8.92-10.1-2.17-5.44-4-11-7.73-15.74A23.61,23.61,0,0,0,424,255c-7.48-2.68-15.21-4.73-22.23-8.62-2.62-1.46-5.12-3.09-6.64-5.81-1.21-2.18-.62-3.5,1.76-4.07Z" transform="translate(-54.91 -95.93)"/><path class="cls-11" d="M459.43,185.93c.53,2.3,1.27,1.56,2.54.4,7.74-7,15.82-3.58,19.84,4.09,2.25,4.29-1.77,13.28-6.55,15.89-5.32,2.9-10.92,1.49-14.67-3.7a2.87,2.87,0,0,0-.46-.39,9.84,9.84,0,0,0-1.22,1c-4.37,5-8.41,4.71-13.83,1.78-4.18-2.25-5.71-6.33-4.71-12.06.06-.36.1-.72.15-1.08,1.69-2.88,3.29-5.83,6.47-7.42C451.47,182.22,455.56,183.15,459.43,185.93Z" transform="translate(-54.91 -95.93)"/><path class="cls-12" d="M103,534.59c-2.59,6.12-7,11.08-10.38,16.73-.83,1.39-1.78,2.7-2.68,4-3.68.08-5.74,3.22-7.11,5.47-3.07,5-5.07,10.77-7.27,16.3-2.11,5.28-3.72,10.76-6.1,16-.27.59-.46,1.28.12,1.75.41.33.79-.18,1.17-.4q11.93-6.69,23.86-13.34c1.18-.65,2.48-1.07,3.68-1.7q7.33-3.84,14.62-7.74a6,6,0,0,1,2.91-.51,14.42,14.42,0,0,1-3.19,3.81c-2.58.07-4.45,1.78-6.59,2.86-9.53,4.78-19,9.76-28.15,15.16-3,1.74-5.94,3.47-9,5-2.23,1.12-3.88.18-3.4-1.86a117.66,117.66,0,0,1,3.37-12.39c2.46-6.87,6.05-13.33,9-20,1.53-3.51,3.48-6.89,4.31-10.63a.82.82,0,0,0-1.14.1,26.23,26.23,0,0,1-6.37,4.93,10,10,0,0,0-4.65,6c-1.51,5.55-4.42,10.47-6.27,15.83-2,5.63-4.28,11.13-6.28,16.74-.26.71-1.45,3.45,1.68,1.88.77-.38,1.55.58,1.79,1.34.72,2.25,2.69,3,4.46,4-2.5,1.8-5.6,1.75-8.38,2.66-.8.26-1-.63-1.2-1.2a11.58,11.58,0,0,1-.53-7.11c2.72-11,7.16-21.47,10.68-32.23a18,18,0,0,1,7.41-9.75c7-4.78,13.86-9.85,20.53-15.11,2.68-2.11,5.35-4.22,8.08-6.25C102.23,534.68,102.48,534.08,103,534.59Z" transform="translate(-54.91 -95.93)"/><path class="cls-4" d="M476,491.78c-2.48-.8-1.4-2.52-.9-4a3.4,3.4,0,0,1,1.47-1.56c3.21-1.91,5.79-4.59,8.68-6.87,4.43-3.5,6.94-3.24,10.29-.6a3.46,3.46,0,0,0,2.53.81A9.66,9.66,0,0,1,495,486C488.92,488.8,482.32,489.81,476,491.78Z" transform="translate(-54.91 -95.93)"/><path class="cls-16" d="M465,291.3c-10.41-6.47-14.23-16.95-17.09-28-.13-.52-.31-1-.47-1.55a26,26,0,0,0-.37-6.23c-.95-5,.74-9.76,1.88-14.45.95-3.85,1.86-7.81,3.91-11.38q11.08-19.35,32.89-23.75a5.6,5.6,0,0,0,1-.41c5.55.42,10.19,2.44,13.39,7.28,4.8,7.29,13.11,12,23.15,8.6a7.16,7.16,0,0,1,1.61-.17c1.55,1.81,4,2.5,5.48,4.42,6.3,8.09,7.94,17.15,6.15,27.1-.53,3-2.32,5.45-2.74,8.42a3.5,3.5,0,0,0,1,3.21,2.71,2.71,0,0,0,3.3.19,7.29,7.29,0,0,1,3.62-.84q2.22,1.66,4.43,3.34c-.1,8.24-7.08,15.61-15.12,15.8a4,4,0,0,0-3.08,1.4A37.85,37.85,0,0,1,515,294.33a3.81,3.81,0,0,0-2.34,2.12c-1.77,0-3.38.13-2.9,2.7a2.16,2.16,0,0,1-1,2.14c-2.68,1.63-5,3.83-8.31,4.39a43.94,43.94,0,0,1-23.17-1.92c-3.14-1.17-6.67-2.65-6.89-6.18C470.2,293.6,467.52,292.77,465,291.3Z" transform="translate(-54.91 -95.93)"/><path class="cls-6" d="M402.67,364.2a36.65,36.65,0,0,1-25.46-13.71c-2.65-3.27-2.66-7.18-1.87-11.11.13-.69-.15-1.84,1.05-1.92.94-.06,1.41.75,1.79,1.46a24,24,0,0,0,6.09,7.9c6.37,4.95,11.21,6.19,17.56,2.21,5.56-3.47,11.19-5,17.31-1.33,2.51,1.5,3.26,3.47,2.11,6.14C417.74,362.05,410.58,363.62,402.67,364.2Z" transform="translate(-54.91 -95.93)"/><path class="cls-17" d="M379.88,331c.16-10.94,6.79-17.45,15.56-22.35,1.88-1.05,3.7-2.57,6.24-2.29,2,.21,3.85.64,4.78,2.5a5.26,5.26,0,0,1-.87,6.08c-1.83,2.12-4,3.77-7,3.4-7-.85-10.86,4.25-12.22,11.41a11.23,11.23,0,0,0,0,3.52c.25,1.94-.43,3.22-2.35,3.61a3.75,3.75,0,0,1-4.06-3.16A24.65,24.65,0,0,1,379.88,331Z" transform="translate(-54.91 -95.93)"/><path class="cls-17" d="M515.2,431.61c2.61.23,4.53.28,6.4.6a7.45,7.45,0,0,1,4.92,3.1,3.07,3.07,0,0,1,.31,3.59,2.74,2.74,0,0,1-3.31,1.09c-1.36-.37-2.82-.49-4.23-.77-3.62-.73-6,1.46-8.13,3.89a47.52,47.52,0,0,1-7.17,7,6.08,6.08,0,0,1-1.58,1c-1.28.39-2.72,2-3.88.61s-.67-3.3.31-4.6a129.52,129.52,0,0,1,11-13.11C511.43,432.42,513.43,431.32,515.2,431.61Z" transform="translate(-54.91 -95.93)"/><path class="cls-17" d="M425.93,392.91c-.12-7.93,6-16.35,13.36-18.63,1.51-.47,3.16-.49,4.27.85a3.74,3.74,0,0,1,.28,4.57c-1.28,2.07-2.45,4.19-5.54,4.09-1.55-.05-4.08,4.23-3.89,6.25a32.19,32.19,0,0,1,0,5.64,4.52,4.52,0,0,1-4.22,4.33c-2.48.27-3-1.47-3.44-3.3C426.4,395.3,426.13,393.89,425.93,392.91Z" transform="translate(-54.91 -95.93)"/><path class="cls-17" d="M416.24,307.19a10.77,10.77,0,0,1-4-.72,2.14,2.14,0,0,1-1.58-2.26,2.06,2.06,0,0,1,1.88-2,4.32,4.32,0,0,1,1.86-.2,7.37,7.37,0,0,0,6.58-1.5c1.22-.88,2.25-1.11,3.28.1s.69,2.35-.29,3.59C421.94,306.79,419.1,307,416.24,307.19Z" transform="translate(-54.91 -95.93)"/><path class="cls-18" d="M288.87,416.36c2.39.35,4.69-.3,7-.67,3.95-.65,10.08,1.73,12.17,5,1.1,1.69.27,2.84-1.37,3.29-2.07.56-4.22.83-6.33,1.23a30.21,30.21,0,0,0-10.52-.15c-4.58.57-9.24.37-13.84.44-7.59.11-14.83,2-22.24,3A284,284,0,0,0,224,434.39a33.09,33.09,0,0,0-19.71,13.43c-2.87,4.05-5.75,8.08-8.6,12.14a8.11,8.11,0,0,1-4.39,3c-3.09,1-5-.36-4.92-3.64a18.28,18.28,0,0,1,4.08-10.71,71.93,71.93,0,0,1,21.63-19.48c5.92-3.44,12.61-4.79,19.24-6.23a224.22,224.22,0,0,1,41.07-5C277.91,417.75,283.38,416.9,288.87,416.36Z" transform="translate(-54.91 -95.93)"/><path class="cls-18" d="M290.64,319.35c-4.12.25-7.07-2.82-10.24-5.05-7.47-5.24-14.49-11.1-21.79-16.55-6.06-4.52-12.83-8.23-20.69-8.76-3.63-.24-6.6,1.67-9.36,3.8a22.53,22.53,0,0,1-5.2,3.43c-3.32,1.33-5.47.93-7.33-1.39-1.36-1.69-1.05-5,.93-7.28,2.62-3,5.51-5.65,9.44-7.08a57.71,57.71,0,0,1,10.12-2.94,10,10,0,0,1,2.68.09c9.8.81,17.4,6.23,24.86,11.86s15.07,11.26,23,16.34a27.35,27.35,0,0,1,5.6,5.14c1.88,2.12,1.87,4.58.94,7.12C293.12,319.37,292.11,319.53,290.64,319.35Z" transform="translate(-54.91 -95.93)"/><path class="cls-18" d="M212.32,311.08c-.54,5.49-1.85,10.46-5.85,14.36a3.16,3.16,0,0,1-3.71.8,2.9,2.9,0,0,1-1.61-3.17,32.71,32.71,0,0,1,5.75-13.3,3.66,3.66,0,0,1,3.95-1.15C212.16,308.93,212.06,310.25,212.32,311.08Z" transform="translate(-54.91 -95.93)"/><path class="cls-19" d="M178.23,473.43c0,1.87-3.3,6.34-5.69,7.05-2.06.61-3.55-.39-3.54-2.38a8.23,8.23,0,0,1,6.22-7.54C177,470.21,178.29,470.64,178.23,473.43Z" transform="translate(-54.91 -95.93)"/><path class="cls-20" d="M501.48,278.82c-.06,4-2.1,6.16-7,7.84-9.2,3.17-17.08.55-24.25-5.3-4.36-3.57-8.09-7.61-8.83-13.55-.5-4,1.12-7.31,3.87-10,2-1.92,4.76-1.68,7.35.75s5.88,3.81,8.7,5.76c2.15,1.49,4.46,1.94,6.5,3.13a61.09,61.09,0,0,0,8.08,3.69C499.43,272.56,501.52,275.48,501.48,278.82Z" transform="translate(-54.91 -95.93)"/><path class="cls-19" d="M480.12,225.67c7.2-.16,9.92,4.94,6.47,12.46a19.59,19.59,0,0,1-6.82,8.3c-2.64,1.77-6.72,2.17-8.76.76s-2.94-4.86-2.11-8.22a20.84,20.84,0,0,1,5.83-9.95l1.2-1.14c.55-.07.95-.31,1-.93A5.86,5.86,0,0,0,480.12,225.67Z" transform="translate(-54.91 -95.93)"/><path class="cls-19" d="M517.47,247.71l-.06,1.58c0,.62,0,1.23,0,1.85-1.61,2.47-2.48,5.34-4.44,7.65a16.4,16.4,0,0,1-4.51,3.83c-2.63,1.45-5.54,2.12-8.2.17s-2.5-5-2-7.72A18.35,18.35,0,0,1,505.22,244c4.87-3.84,8.42-3.42,12.2,1.35A3.64,3.64,0,0,0,517.47,247.71Z" transform="translate(-54.91 -95.93)"/><path class="cls-22" d="M482.42,232.66c0,2.68-3.36,7.67-5.78,8.58-1.78.67-3.38-.36-3-2.13.79-3.4,2.37-6.42,5.64-8.12C481.21,230,482.42,230.75,482.42,232.66Z" transform="translate(-54.91 -95.93)"/><path class="cls-22" d="M511.84,249c-.95,2.93-2.22,6.18-5.62,7.9-1.86.95-3.58-.18-3.11-2.1.84-3.38,2.41-6.42,5.72-8.07C510.71,245.82,511.89,246.61,511.84,249Z" transform="translate(-54.91 -95.93)"/></svg>`

function SignUpPage({ signupType, go, onNotice }: { signupType?: 'client' | 'provider'; go: (path: string) => void; onNotice: (m: string) => void }) {
  const nav = (path: string) => (e: ReactMouseEvent) => {
    e.preventDefault()
    go(path)
  }
  return (
    <section className="signup">
      <div className="signup__wrap">
        <div className="signup__hero" dangerouslySetInnerHTML={{ __html: SIGNUP_HERO_SVG }} />
        <h2 className="signup__title">Join Tryst.link</h2>

        {!signupType && (
          <div className="signup__card">
            <p>
              Tryst.link is owned and operated by sex workers and technologists working together.{' '}
              <a href="/about" onClick={nav('/about')}>Learn more about us!</a>
            </p>
            <p>
              Brought to you by{' '}
              <a href="https://assemblyfour.com/" target="_blank" rel="noreferrer">Assembly Four</a>, the same team behind{' '}
              <a href="https://switter.at" target="_blank" rel="noreferrer">Switter</a>!
            </p>

            <div className="signup__cta-row">
              <div className="signup__cta-col">
                <a href="/sign_up?type=provider" onClick={nav('/sign_up?type=provider')} className="signup__btn">
                  I am a provider
                </a>
                <p className="signup__caption">
                  I want to advertise my Escorting, BDSM, Massage, or Online Services.
                </p>
              </div>
              <div className="signup__cta-col">
                <a href="/sign_up?type=client" onClick={nav('/sign_up?type=client')} className="signup__btn">
                  I am a client
                </a>
                <p className="signup__caption">I want to search for providers in my area.</p>
              </div>
            </div>
          </div>
        )}

        {signupType && (
          <SignupForm signupType={signupType} go={go} onNotice={onNotice} />
        )}
      </div>
    </section>
  )
}

function SignupForm({ signupType, go, onNotice }: { signupType: 'client' | 'provider'; go: (path: string) => void; onNotice: (m: string) => void }) {
  const nav = (path: string) => (e: ReactMouseEvent) => {
    e.preventDefault()
    go(path)
  }
  const isProvider = signupType === 'provider'
  const otherType = isProvider ? 'client' : 'provider'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [passwordConfirm, setPasswordConfirm] = useState('')
  const passwordConfirmRef = useRef<HTMLInputElement | null>(null)
  const emailWarnDomains = ['aol.com', 'yahoo.com', 'verizon.net']
  const emailDomain = email.split('@')[1] || ''
  const showEmailWarning = emailWarnDomains.includes(emailDomain.toLowerCase())
  // DOB max = today minus 18 years (so the HTML date picker enforces age >= 18)
  const dobMax = useMemo(() => {
    const d = new Date()
    d.setFullYear(d.getFullYear() - 18)
    return d.toISOString().slice(0, 10)
  }, [])
  useEffect(() => {
    const el = passwordConfirmRef.current
    if (!el) return
    el.setCustomValidity(passwordConfirm && password !== passwordConfirm ? 'Passwords do not match' : '')
  }, [password, passwordConfirm])
  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (password !== passwordConfirm) {
      onNotice('Passwords do not match.')
      return
    }
    // After signup, hand off to the external auth system the lead maintains.
    window.location.href = LOGIN_URL
  }
  return (
    <>
      <div className="signup__card signup__card--form">
        <h2 className="signup__section-title">Policies</h2>
        {isProvider ? (
          <>
            <p>
              Welcome to Tryst.link, home of the independent escort! We're excited that you want to join us. Before
              you create your account there are some important things you need to agree to:
            </p>
            <ul className="signup__list">
              <li>You must be over the age of 18 and the age of majority in your jurisdiction to use Tryst.link.</li>
              <li>You must adhere to your local laws and agree not to offer any services that are prohibited in that jurisdiction.</li>
              <li>You must be creating an account of your own free will, free of any outside pressure, and that account must remain in your control only.</li>
              <li>You must provide valid identification to verify your age before you can create a profile.</li>
              <li>You must have your own contact details that you do not share with any other worker or business.</li>
              <li>Your photos must be of you and of a high quality. This doesn't mean they need to be professionally taken but they must be high resolution.</li>
              <li>You must have the rights to use all photos you upload and they must be an accurate representation of yourself.</li>
              <li>Tryst reserves the right to refuse advertising at our discretion as we endeavour to maintain a high standard of quality, image representation and integrity.</li>
              <li>By signing up to Tryst.link you agree that you are doing so of your own free will, free of outside pressure, and that you have read and agreed to our Advertising Policy, Terms of Service, Code of Conduct, and Privacy Policy.</li>
            </ul>
            <div className="signup__alert signup__alert--warning">
              <p className="mb-0">
                Tryst reserves the right to refuse advertising at our discretion, as we endeavour to maintain a high
                standard in quality, image presentation, and integrity.
              </p>
            </div>
          </>
        ) : (
          <>
            <p>You must be over the age of 18 and the age of majority in your jurisdiction to be a member of Tryst.link.</p>
            <ul className="signup__list">
              <li>Be respectful.</li>
              <li>No spamming.</li>
              <li>No aggressive or abusive behaviour.</li>
            </ul>
            <p>
              Failure to follow these policies will result in a permanent suspension of your account and being banned
              from creating future accounts.
            </p>
          </>
        )}
      </div>

      <hr className="signup__divider" />

      <div className="signup__section">
        <h2 className="signup__section-title">{isProvider ? 'Provider' : 'Client'} sign up</h2>

        <div className="signup__notice">
          <p>
            <strong>{isProvider ? 'Want to contact providers' : 'Need to create an advert'}?</strong>{' '}
            Create a{' '}
            <a href={`/sign_up?type=${otherType}`} onClick={nav(`/sign_up?type=${otherType}`)}>
              {otherType} account
            </a>{' '}
            instead.
          </p>
        </div>

        <form onSubmit={onSubmit} className="signup__form" action={`/sign_up?type=${signupType}`} method="post" noValidate={false}>
          <input type="hidden" name="user_type" value={signupType} />
          <div className="signup__field">
            <label htmlFor="signup-name" className="signup__label signup__label--required">
              {isProvider ? 'Working name' : 'Display name'}
            </label>
            <input
              id="signup-name"
              name="name"
              type="text"
              required
              maxLength={50}
              className="signup__input"
            />
            <p className="signup__hint">
              {isProvider
                ? 'This will be displayed on your profile. We recommend using your working name, not your legal name. No locations, emojis, or symbols please.'
                : `This is the name providers will see when you message them.`}
            </p>
          </div>

          <div className="signup__field">
            <label htmlFor="signup-email" className="signup__label signup__label--required">Email address</label>
            {showEmailWarning && (
              <div className="signup__alert signup__alert--warning">
                <strong>We recommend you use a different email account for Tryst.</strong>
                <br />
                <em>{emailDomain}</em> is known for blocking emails from adult sites like ours and we recommend you
                instead use another provider such as{' '}
                <a href="https://protonmail.com/" target="_blank" rel="noreferrer">ProtonMail</a> or{' '}
                <a href="https://www.hushmail.com" target="_blank" rel="noreferrer">Hushmail</a>, for your Tryst
                account.
              </div>
            )}
            <input
              id="signup-email"
              name="login"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={e => setEmail(e.target.value)}
              className="signup__input"
            />
            <p className="signup__hint">
              {isProvider
                ? "This is how we will keep in touch with you. We recommend using a different address for your account and profile so you're always sure an email is really from us."
                : "This is how we will let you know about replies to your messages. We recommend you don't use a business or shared email address."}
            </p>
          </div>

          <div className="signup__field">
            <label htmlFor="signup-password" className="signup__label signup__label--required">Password</label>
            <input
              id="signup-password"
              name="password"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              value={password}
              onChange={e => setPassword(e.target.value)}
              className="signup__input"
            />
            <p className="signup__hint">
              8 characters minimum. Make sure to set a <strong>strong, unique</strong> password to protect your account.{' '}
              <a href="/en-gb" onClick={nav('/en-gb')}>Check out our password recommendations</a> for tips on creating
              and managing good passwords.
            </p>
          </div>

          <div className="signup__field">
            <label htmlFor="signup-password2" className="signup__label signup__label--required">Repeat your password</label>
            <input
              id="signup-password2"
              name="password-confirm"
              ref={passwordConfirmRef}
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              value={passwordConfirm}
              onChange={e => setPasswordConfirm(e.target.value)}
              className="signup__input"
            />
          </div>

          {!isProvider && (
            <>
              <div className="signup__field">
                <label htmlFor="signup-about" className="signup__label signup__label--required">About</label>
                <textarea
                  id="signup-about"
                  name="about"
                  required
                  maxLength={300}
                  className="signup__input signup__input--textarea"
                />
                <p className="signup__hint">
                  Tell us something about yourself! Age, location, hobbies, and what you're looking for are great
                  starting points. Max 300 characters, this will be visible to providers you contact.
                </p>
              </div>

              <div className="signup__field">
                <label htmlFor="signup-dob" className="signup__label signup__label--required">Date of birth</label>
                <input
                  id="signup-dob"
                  name="date_of_birth"
                  type="date"
                  required
                  max={dobMax}
                  className="signup__input"
                />
              </div>
            </>
          )}

          <div className="signup__field signup__field--check">
            <input id="signup-age" name="age_check" value="1" type="checkbox" required className="signup__check" />
            <label htmlFor="signup-age" className="signup__check-label">
              I agree to the platform policies and that I am over the age of 18 and the age of majority in my
              jurisdiction.
            </label>
          </div>

          <p className="signup__legal">
            {isProvider ? (
              <>
                By signing up to Tryst.link you agree that you are doing so of your own free will, free of outside
                pressure, and that you have read and agreed to our{' '}
                <a href="/advertising-policy" onClick={nav('/advertising-policy')}>Advertising Policy</a>,{' '}
                <a href="/terms" onClick={nav('/terms')}>Terms of Service</a>,{' '}
                <a href="/code-of-conduct" onClick={nav('/code-of-conduct')}>Code of Conduct</a>, and{' '}
                <a href="/privacy" onClick={nav('/privacy')}>Privacy Policy</a>.
              </>
            ) : (
              <>
                By signing up, you agree to our{' '}
                <a href="/terms" onClick={nav('/terms')}>Terms of Service</a>,{' '}
                <a href="/code-of-conduct" onClick={nav('/code-of-conduct')}>Code of Conduct</a>, and{' '}
                <a href="/privacy" onClick={nav('/privacy')}>Privacy Policy</a>.
              </>
            )}
          </p>

          <div className="signup__submit">
            <button type="submit" className="signup__btn signup__btn--primary">Next</button>
          </div>
        </form>
      </div>
    </>
  )
}

/* ------------------------------------------------------------------ */
/* Legal pages (/terms, /privacy, /advertising-policy, ...)            */
/* ------------------------------------------------------------------ */
type LegalPageDef = { title: string; bodyHtml: string; updated?: string }

const LEGAL_PAGES: Record<string, LegalPageDef> = {
  terms: {
    title: 'Terms',
    updated: '2026-07-31',
    bodyHtml: `
<h2><abbr title="Too long; didn't read">TL;DR</abbr> – Overview of these Terms</h2>
<p>Below is a short overview of our Terms of Service. We encourage you to read our full terms carefully and nothing in this summary replaces, changes or takes precedence our over full Terms of Service.</p>
<ul>
  <li>You must be 18 (or the age majority in your jurisdiction) and using Tryst.link of your own free will</li>
  <li>Tryst.link is an advertising platform only – we are not responsible for bookings, payments or services between users</li>
  <li>Memberships and features are purchased using Tryst Love Credit (TLC)</li>
  <li>Your purchase of TLC is generally non-refundable except where the law requires otherwise</li>
  <li>You are responsible for your own content and conduct and must comply with all Tryst policies</li>
  <li>You own your own content</li>
  <li>We may suspend or terminate your account in certain circumstances, and you may close your account at any time</li>
  <li>Our liability to you is limited, and you agree to indemnify us for your breach of these Terms, your content, or your unlawful conduct</li>
  <li>These Terms are governed by the laws of Victoria, Australia</li>
</ul>

<h2 class="legal__h2" id="section-1">1. Who are we and what do we do?</h2>
<p>Hello! We're jumping with joy to see you have decided to use our Tryst.link services and products (which we will refer to as the "Services", "Tryst.link", "the Site" or the "Platform").</p>
<p>Tryst.link is designed, developed and delivered as an Assembly Four Pty Ltd (<abbr title="Australian Business Number">ABN</abbr>: 42 625 731 008) project based out of Melbourne, Australia. We are a collective of sex workers and technologists dedicated to empowering the communities we serve. We build technological solutions <em>for</em> sex workers – in collaboration <em>with</em> them.</p>

<h2 class="legal__h2" id="section-2">2. About these Terms of Service and our Platform</h2>
<p>The Terms of Service (which we will refer to as the "Terms") set out the rules that will govern our business relationship with you and your access to and use of Tryst.link and our Services. Please read these Terms carefully as they form a legally binding contract between you ("you", "the user", "user") and Assembly Four Pty Ltd (<abbr title="Australian Business Number">ABN</abbr>: 42 625 731 008) (referred to as "Assembly Four", "us", "our", "ours").</p>
<p>The Platform and suite to be accessed via its website <a href="/">Tryst.link</a>. You can view Tryst.link without an account, but to access certain features you must create an account with a display name, username, and password, be verified, and create a profile. Any information you provide us is governed by our <a href="/privacy">Privacy Policy</a>.</p>
<p>As a user you are able to engage in the following activities which include but are not limited to:</p>
<ul>
  <li>creating an account and profile;</li>
  <li>uploading content;</li>
  <li>creating blogs or testimonials;</li>
  <li>purchasing Tryst Love Credit ("TLC"); and</li>
  <li>activating different levels of memberships by using Tryst Love Credit.</li>
</ul>
<p>By using Tryst.link, you are agreeing to comply with our:</p>
<ul>
  <li><a href="/terms">Terms of Service</a> – these are the terms and conditions set out in this document;</li>
  <li><a href="/advertising-policy">Advertising Policy</a> – this policy sets out the rules that you must follow when creating and maintaining a profile to list and advertise your services on the Platform;</li>
  <li><a href="/code-of-conduct">Code of Conduct</a> – this code sets out the standards of behaviour that all users of Tryst.link must comply with; and</li>
  <li><a href="/privacy">Privacy Policy</a> – this policy provides information about how we handle your personal information.</li>
</ul>

<h2 class="legal__h2" id="section-3">3. How do I reach you?</h2>
<p>You can send us postal mail that is monitored to the following address:</p>
<address class="legal__address">Assembly Four<br/>Suite 37, 135 Cardigan St<br/>Carlton, VIC 3053<br/>Australia</address>
<p>If you have any issues, questions or concerns with our <a href="/terms">Terms of Service</a>, <a href="/advertising-policy">Advertising Policy</a>, <a href="/code-of-conduct">Code of Conduct</a>, or <a href="/privacy">Privacy Policy</a> please contact us through legal@tryst.link.</p>
<p>Please be advised that any explanation we provide <em>cannot be considered legal advice.</em></p>

<h2 class="legal__h2" id="section-4">4. Who can use the Service?</h2>
<p>No one under eighteen (18) years old is allowed to create an account or use the Platform. In places where the age of majority is not eighteen (18) years old, you must be over the age of twenty-one (21) years in order to create an account or use the Platform.</p>
<p>By using the Platform, you confirm that:</p>
<ul>
  <li>you are eighteen (18) years of age or older;</li>
  <li>you are over the age of majority in your country of legal residence;</li>
  <li>you are using the Platform of your own free will; and</li>
  <li>you will comply with these Terms, our policies and all applicable local, state, federal and international laws, rules, and regulations in the jurisdiction in which you are located or provide services. This includes, without limitation, local laws which regulate the provision of sex work services in your location.</li>
</ul>

<h2 class="legal__h2" id="section-5">5. Role of the Platform</h2>
<p>Tryst.link is an advertising Platform only. We provide a platform where users may publish and view advertisements. We are not a party to, take no part in, and are not responsible for the outcome of, any arrangement, communication, transaction, or service that may result from the advertisements published on the Platform.</p>
<p>In particular, and without limiting the generality of the above, you acknowledge and agree that:</p>
<ul>
  <li><strong>no booking service.</strong> We do not arrange, schedule, confirm, broker, facilitate, negotiate, or otherwise participate in the booking of any service, meeting, or appointment between users, between users and advertisers, or between users and any third party as a result of any advertisement on the Platform. Any such arrangements are made directly and exclusively between the parties involved;</li>
  <li><strong>no payment processing for advertised services.</strong> We do not collect, receive, hold, transmit, escrow, refund, disburse, or otherwise process any payment, fee, deposit, gratuity, or other consideration in connection with any service, meeting, or appointment that may result from any advertisement on the Platform. All such payments are made directly between the parties involved, through means determined solely by them, and Tryst.link has no involvement in or visibility over those payments. The only payments processed by us are those made directly to Tryst.link for Tryst Love Credits and memberships, as described in Sections 6 and 9 below;</li>
  <li><strong>no agency, employment, or partnership.</strong> No advertiser or other user is an employee, agent, contractor, partner, joint venturer, or representative of Assembly Four. Nothing on the Platform should be interpreted as an offer, recommendation, endorsement, or guarantee by us of any user, advertisement, or service;</li>
  <li><strong>no responsibility for user content.</strong> As set out in Section 7, we are not responsible for the accuracy, completeness, legality, or appropriateness of any advertisement or other content posted by users on the Platform. We do not verify or endorse the accuracy of any advertisement and make no representation that any advertised service will be provided as described or at all. Users should conduct their own enquiries and exercise their own judgment before engaging with any other user; and</li>
  <li><strong>no responsibility for outcomes.</strong> As set out in Section 7, you are solely responsible for your interactions with other users, including any communications, arrangements, payments, and services that occur on or off the Platform. Assembly Four accepts no responsibility or liability, direct or indirect, for the conduct, performance, non-performance, quality, legality, safety, or outcome of any service, meeting, arrangement, or payment that may result from your use of the Platform.</li>
</ul>

<h2 class="legal__h2" id="section-6">6. Membership services</h2>
<p>To advertise your services and post content on the Site as a provider you must sign up for a membership and create a profile.</p>
<p>The Platform has paid memberships at various price points which unlocks access to different feature sets which can be redeemed with Tryst Love Credits. There is also a Lite (Free) option, which allows users to maintain a listing on Tryst.link for free.</p>
<p>Information about our different membership options, membership entitlements and inclusions and associated pricing is available on <a href="/memberships">our memberships page</a>. Information about how you can manage your membership is available on <a href="/en-gb">our payments support page</a>. Please read the membership entitlements carefully for your selected level so you are aware of the services available to you on your membership. We will not reimburse you for incorrect membership choices.</p>
<p>Except to the extent required by applicable law (including the Australian Consumer Law), we are not obligated to reimburse credit due to Platform outages, however we may choose to do so at our own discretion.</p>
<p>Clients may also create an account on the Platform. This is free to do and allows you to communicate with providers using the Tryst.link messaging system. However, you do not need to create a profile to access and use the Platform, or to procure advertised services.</p>

<h2 class="legal__h2" id="section-7">7. User conduct</h2>
<p>You acknowledge and agree that you, and not Assembly Four nor the Site, are entirely responsible for ensuring all content and communications posted or exchanged through the Platform adhere to the Site policies and applicable laws.</p>
<p>While we take steps to moderate profile content uploaded to our Site we do not control submitted user content and as such, do not guarantee its accuracy, integrity or quality. You understand that by using the Platform you may be exposed to content that is intended for an adult audience.</p>
<p>To report a suspected breach of these Terms please use the built-in reporting feature, with supporting evidence.</p>
<p>You are solely responsible for any content or information you post on the Site. You are also responsible for your interactions, including any communications made through the Site. We reserve the right, but have no obligation, to review disputes between you and other users.</p>
<p>You agree that you will access and use the Platform and engage with other users on the Site in accordance with these Terms, the Advertising Policy and our Code of Conduct.</p>
<p>If you use the Platform in a manner that violates these Terms or any of our policies in any way, we may, at our sole discretion, but are not required to, suspend or terminate your account, disable or limit your access to the Site and/or take any other steps that we deem appropriate to address the situation.</p>

<h2 class="legal__h2" id="section-8">8. Safety</h2>
<p>We work hard to ensure our Platform is a safe place for all users. By using our Services, you agree that:</p>
<ul>
  <li>you will not use the Platform for any purpose that is illegal or prohibited in these Terms or the <a href="/code-of-conduct">Code of Conduct</a>;</li>
  <li>you will not advertise the Services to any person under 18 and the age of majority in your country;</li>
  <li>you will not create multiple accounts, except as permitted in our <a href="/advertising-policy">Advertising Policy</a>;</li>
  <li>you will not use any robot, spider, crawler, scraper, or other automated means to interface with or access the Platform or extract other users' information;</li>
  <li>you will not upload viruses or other malicious code or otherwise compromise the security of the Platform;</li>
  <li>you will not post or transmit any communication designed to or intended to obtain password, account, or private information from any Tryst.link user;</li>
  <li>you will not use or develop any third-party application that interacts with other users' content or the Platform without our written consent;</li>
  <li>you will not use the Platform in a way that could interfere with, disrupt, negatively affect, or inhibit other users from fully enjoying the Services, or that could damage, disable, overburden, or impair the functioning of the Platform;</li>
  <li>you will not submit or transmit any content that is forbidden in these Terms, our policies (including our <a href="/code-of-conduct">Code of Conduct</a> and <a href="/advertising-policy">Advertising Policy</a>) or that is libellous, defamatory, graphic violence, threats, obscene, abusive, offensive, hate speech, incitements of violence, profane, or that infringes on any copyright or other rights of any other person;</li>
  <li>you will not post or transmit any communication promoting underage, non-consensual, or other illegal sexual themes, whether simulated or real;</li>
  <li>you will not post or transmit any communication promoting the sexual exploitation of minor(s);</li>
  <li>you will not post or transmit any communication promoting the sexual exploitation of any individual(s);</li>
  <li>you will not sell, assign, or otherwise transfer your account or let another person access or use your account;</li>
  <li>you will not attempt to circumvent any content-filtering techniques we employ, or attempt to access areas or features of the Platform that you are not authorised to access;</li>
  <li>you will not probe, scan, or test the vulnerability of our Platform or any system or network; and</li>
  <li>you will not encourage or promote any activity that violates these Terms or any of our policies (including our <a href="/code-of-conduct">Code of Conduct</a> and our <a href="/advertising-policy">Advertising Policy</a>).</li>
</ul>

<h2 class="legal__h2" id="section-9">9. Tryst Love Credits - billing and payments</h2>
<p>Tryst.link memberships are paid for with Tryst Love Credit. To activate a paid subscription, you can purchase TLCs through supported purchase methods. Information about these methods is available <a href="/en-gb">here</a>.</p>
<p>You are permitted to purchase up to 500 TLC per day. This is then used to pay for your chosen membership. For information about how to purchase TLC please see <a href="/en-gb">managing your membership</a>.</p>
<p>With respect to TLCs:</p>
<ul>
  <li>a single Tryst Love Credit is equivalent to 1 Euro;</li>
  <li>except to the extent required by applicable law (including the Australian Consumer Law) and as set out in these Terms, all sales are final and TLC is non-refundable for a change of mind;</li>
  <li>reasonable transaction fee(s) may apply; and</li>
  <li>we are not responsible for any transaction fees incurred.</li>
</ul>
<p>We may, from time to time and in our discretion, gift Tryst Love Credit to you including as part of campaigns we run. Tryst Love Credit which is gifted to you by us, and not purchased, will expire 12 months from the date of issue or as otherwise indicated. TLC which you purchase does not have an expiry date.</p>

<h2 class="legal__h2" id="section-10">10. Refund policy</h2>
<p>Except to the extent required by applicable law (including the Australian Consumer Law) and as expressly set out in these Terms, we do not offer refunds or reimburse Tryst Love Credit, including for change of mind refunds.</p>
<p>However, in certain circumstances we may choose to provide you with a refund (at our sole discretion) or be required to do so under applicable laws.</p>
<p>In the case you are offered a refund, the refund will be applied to the original purchase method, if supported. Where this method isn't supported, you will be required to provide us with alternative payment details for a supported method to allow us to process the refund.</p>

<h2 class="legal__h2" id="section-11">11. Chargebacks</h2>
<p>Chargebacks are issued on behalf of a customer from a Bank or Card Issuer to reverse a charge that is believed to be fraudulent.</p>
<p>We will be given the opportunity to contest the chargeback and, if required, to provide information on the account and services provided to the Bank and/or Card Issuer. If a chargeback process has been initiated, we may disable the associated profile on the Platform until the chargeback process has been completed.</p>
<p>Users who have initiated multiple chargebacks may have their accounts terminated.</p>
<p>Fees incurred during the chargeback process may be forwarded onto the user and may be required to be paid before the account will be reinstated.</p>

<h2 class="legal__h2" id="section-12">12. Service availability</h2>
<p>Your access and use of the Platform may be interrupted from time to time, including as a result of an equipment malfunction, maintenance, or repair of the Platform, or due to any other reason within, or outside of, our control.</p>
<p>We reserve the right to:</p>
<ul>
  <li>suspend or discontinue the availability of the Platform, any Service we offer, and to remove any content from the Platform; and</li>
  <li>impose limits on certain features and services or restrict your access to parts of the Site,</li>
</ul>
<p>(each a "Change") at any time at our sole discretion without prior notice or liability if:</p>
<ul>
  <li>you breach these Terms, our Advertising Policy, our Code of Conduct or any of our other policies;</li>
  <li>in the event of an emergency or disaster or if a disruption or other business continuity event occurs which impacts our business operations or the provision of the Service; or</li>
  <li>we consider that the refusal of registration or the closure of your user account is necessary to comply with our obligations at law.</li>
</ul>
<p>We may also make a Change for any other reason. If this Change results in a material detrimental impact on your use of the Services, then we will provide you with at least 60 days prior notice to your account's registered email address (<strong>Change Notice Period</strong>). Once we have notified you of the proposed Change you may, within 10 days of receipt of that notice, elect to terminate your membership, close your account and stop using the Service. Where you elect to terminate your membership, this will take effect at the end of the Change Notice Period, unless you would like to terminate and close your account earlier. Where you elect to terminate, we encourage you to use your Tryst Love Credit during the Change Notice Period (noting that to spend your TLC you must have an active membership). If you do not elect to terminate within the 10 day period, you waive your right to terminate under this Section 12.</p>
<p>The Platform should not be used or relied upon for storage of your content and you are directed to retain your own copies of your data. Please contact support if you wish to download a copy of your content and data.</p>

<h2 class="legal__h2" id="section-13">13. Account security</h2>
<p><a href="/en-gb">The Platform provides multiple ways for you as the user to keep your account safe and secure</a>.</p>
<p>Except to the extent required by applicable law (including the Australian Consumer Law) or as otherwise set out in these Terms, we are not obligated to reimburse Tryst Love Credit in any situation, however we may choose to do so at our own discretion and are not obligated to reimburse credit due to account misuse or otherwise due to your fault or error.</p>

<h2 class="legal__h2" id="section-14">14. Privacy</h2>
<p>Your privacy is important to us. We may ask you to, or you may provide, personal information when you use our Services. How we collect, use and disclose your Personal Information is set out in our <a href="/privacy">Privacy Policy</a>.</p>
<p>Our <a href="/privacy">Privacy Policy</a> explains our commitment to the protection of your personal information. By providing your personal information to us (including by using the Services), you agree to us collecting, using, and processing your personal information in accordance with our Privacy Policy and these Terms.</p>
<p>If you become aware of or suspect any misuse or loss of, or unauthorised access to or disclosure of, your personal information in connection with the Services, you must let us know immediately.</p>

<h2 class="legal__h2" id="section-15">15. Intellectual property and Your Content</h2>
<p>In this Section 15, "Intellectual Property Rights" means any intellectual property rights anywhere in the world, whether or not now existing, including rights in relation to copyright (registered or unregistered), inventions (including patents, innovation patents and utility models), confidential information, technical information and know-how, registered and unregistered designs, registered and unregistered trade marks, circuit layout rights and rights in databases.</p>
<h3 class="legal__h3">15.1 Ownership of the Services</h3>
<p>You agree that Assembly Four and/or its related bodies corporate (and/or their respective third-party licensors) own and retain all rights, title and interest (including all Intellectual Property Rights) in the Services.</p>
<p>We grant you a limited, non-exclusive, revocable licence to access and use the Services in accordance with, and subject to, these Terms, your membership type (where applicable) and all applicable laws.</p>
<h3 class="legal__h3">15.2 Ownership of Feedback</h3>
<p>You agree that the Intellectual Property Rights subsisting in any feedback, suggestions and recommendations that you provide to us related to our Services, including in respect of product improvements, new features and functionality suggestions, are owned by and assigned to Assembly Four under any applicable law (including, section 197 of the <em>Copyright Act 1968</em> (Cth)) or in equity.</p>
<h3 class="legal__h3">15.3 Ownership of Your Content</h3>
<p>You own all right, title and interest (including Intellectual Property Rights) in and to the data and content you share with us in order to receive the Services, including information and images you upload or post to your profile on the Platform ("Your Content").</p>
<p>You grant Assembly Four and its related bodies corporate a non-exclusive, worldwide, revocable, royalty free licence to use, disclose, copy, transmit, store, back-up and modify Your Content solely in connection with the provision of the Services to you. This licence includes a right for Assembly Four to permit its subcontractors to exercise any right granted under the licence, solely in connection with the provision of the Services to you.</p>
<h3 class="legal__h3">15.4 Consents</h3>
<p>You must ensure that you have obtained any consents as may be necessary or desirable to enable you to disclose Your Content to us so that we may provide the Services in accordance with these Terms.</p>

<h2 class="legal__h2" id="section-16">16. Copyright complaint</h2>
<p>We respect copyright. It is our policy to promptly respond to any claim that content posted on the Platform infringes copyright or other intellectual property rights ("infringement") of any person.</p>
<p>We will use reasonable efforts to investigate notices of alleged infringement and will take appropriate actions under applicable intellectual property laws and these Terms where we believe infringement has occurred, including removing or disabling access to the content claimed to be infringing and/or terminating accounts and access to the Platform.</p>
<p>To notify us of a possible infringement, you must submit your notice in writing to copyright@tryst.link and include a detailed description of the alleged infringement.</p>

<h2 class="legal__h2" id="section-17">17. Legal notices, disputes and complaints</h2>
<p>Please direct all legal notices or inquiries to legal@tryst.link and please include a detailed description of your request along with any supporting evidence or documentation.</p>
<p>Similarly, if you have a complaint about the Services, please contact us at by filling out a form on <a href="/en-gb">our website</a> with a detailed description of your complaint and any supporting information. Our team will investigate your complaint and aim to provide you with a response within 10 business days of receipt (noting that this timeframe is a target only as actual response times may vary depending on the nature and complexity of your complaint).</p>
<p>If you are not satisfied with the outcome of your complaint, you may raise the matter further with us by replying to our response, or you may seek independent advice regarding any other rights or remedies available to you under applicable law.</p>
<p>Nothing in this Section 17 limits any other rights you may have.</p>

<h2 class="legal__h2" id="section-18">18. Links</h2>
<p>Third-party services may link to Your Content (such as search engines or blogs), because we have no control over third-party services, we do not endorse and are not responsible or liable for any content, advertising, products or other materials available on such services.</p>
<p>You further acknowledge and agree that we shall not be held responsible or liable, directly or indirectly, for any damage, loss caused or alleged to be caused by or in connection with the use of or reliance on any such goods or services available through any such third-party service.</p>

<h2 class="legal__h2" id="section-19">19. Acceptance of Terms</h2>
<p>To agree to these terms, you must be of legal age in your jurisdiction and over the age of 18. By using the Services, you are agreeing that the Services are being used of your own free will, free of any outside pressure and that you will comply with and be legally bound by these terms as well as our Privacy Policy, Code of Conduct, Advertising Policy and all applicable laws. If you do not agree to any provision of these Terms, you must discontinue the registration process, discontinue your use of the Services, and, if you are already registered, delete your account.</p>

<h2 class="legal__h2" id="section-20">20. Liability</h2>
<h3 class="legal__h3">20.1 NON-EXCLUDABLE OBLIGATIONS</h3>
<p>To the extent that you acquire goods or services from us as a 'consumer' (as that term is defined in section 3 of the <em>Competition and Consumer Act 2010</em> (Cth)), you may have certain rights and remedies (including, without limitation, consumer guarantee rights) that cannot be excluded, restricted or modified by agreement.</p>
<p>Nothing in these Terms operates to exclude, restrict or modify the application of any implied condition or warranty, provision, the exercise of any right or remedy, or the imposition of any liability, implied or conferred under the Australian Consumer Law or any other statute (a "<strong>Non-excludable Obligation</strong>"), the exclusion, restriction or modification of which would:</p>
<ul>
  <li>contravene that statute; or</li>
  <li>cause any term of these Terms to be void.</li>
</ul>
<p>To the extent permitted by law, if any Non-excludable Obligation is imposed and we are able to limit its liability, then our liability to you for any damage, loss, cost, expense or liability arising out of, as a result of your use of the Site will be limited to, at our discretion:</p>
<ul>
  <li>in the case of products or goods:
    <ul>
      <li>replacement or repair of the products or goods or supplying the equivalent products or goods again; or</li>
      <li>paying the cost of replacing or repairing the products or goods or of acquiring equivalent products or goods; and</li>
    </ul>
  </li>
  <li>as applicable, in the case of services:
    <ul>
      <li>supplying the services again; or</li>
      <li>paying the cost of having the services supplied again.</li>
    </ul>
  </li>
</ul>
<h3 class="legal__h3">20.2 LIMITATION OF LIABILITY</h3>
<p>To the extent permitted by law, neither party is liable for any special, incidental, punitive, exemplary, indirect or consequential losses, as well as business interruption losses, loss of revenue, loss of anticipated savings, loss of profits, loss of goodwill, loss of reputation, loss of interest or business opportunity, costs of procurement or substitution of goods, technology or services, and loss of information or data (including the costs of recovering or reconstructing any lost or corrupted data), however so arising in connection with these Terms.</p>
<p>To the extent permitted by law, Assembly Four's liability to you arising directly or indirectly under or in connection with these Terms, or the non-performance of these terms, and whether arising under any indemnity or statute, in tort (for negligence or otherwise) or on any other basis in law or equity is limited, in aggregate, to AUD $1,000.</p>

<h2 class="legal__h2" id="section-21">21. Warranty</h2>
<p>To the extent permitted by law and except in relation to Non-excludable Obligations, the services are provided on an 'as is' and 'as available' basis, without any warranties or conditions of any kind either express or implied, including but not limited to implied warranties and conditions of accuracy or reliability, title, merchantability, fitness for a particular purpose or non-infringement, or any other warranty, condition, guarantee or representation.</p>
<p>We do not warrant and have no liability to any party (including to you) in relation to:</p>
<ul>
  <li>the accuracy, completeness or reliability of information available through the Services;</li>
  <li>the safety, security, availability or functionality of the Services;</li>
  <li>any websites or inputs provided by third parties; or</li>
  <li>services not provided by us.</li>
</ul>

<h2 class="legal__h2" id="section-22">22. Indemnity</h2>
<p>To the extent permitted by law, You indemnify us against any liability, loss, harm, damage, cost or expense we may suffer or incur (including as a consequence of any claim made by a third party, and including legal costs and expenses on a full indemnity basis) arising from or in connection with your content, your breach of these Terms or the terms and policies they incorporate by reference, your violation of any law or your violation of the rights of any third party in connection with the Services.</p>

<h2 class="legal__h2" id="section-23">23. Termination of Services</h2>
<h3 class="legal__h3">23.1 Termination by Assembly Four</h3>
<p>We may terminate or suspend access to your Tryst.link account immediately, without prior notice or liability if:</p>
<ul>
  <li>you breach these Terms, our Advertising Policy, our Code of Conduct or any of our other policies;</li>
  <li>in the event of an emergency or disaster or if a disruption or other business continuity event occurs which impacts our business operations or the provision of our Services;</li>
  <li>in the event of a security incident or concern. This includes where we reasonably believe that your account has been compromised, or that your account or use of the Platform poses a security risk to the Platform, other users, or any third party; or</li>
  <li>we consider that the refusal of registration or the closure of your user account is necessary to comply with our obligations at law.</li>
</ul>
<p>We may also terminate or suspend access to your Tryst.link account for any other reason with at least 60 days prior notice to your account's registered email address. Where we elect to do this, we encourage you to use up your Tryst Love Credit during this notice period (noting that to spend Tryst Love Credit you must have an active membership and access to your Tryst.link account). If you have any questions or concerns after receiving this notice you can reach out to us at by filling out a form on <a href="/en-gb">our website</a>.</p>
<h3 class="legal__h3">23.2 Termination by users</h3>
<p>If you wish to terminate your account, you may simply discontinue using the Platform, <a href="/en-gb">delete your account</a>, or request your account to be removed from the Platform. It is your responsibility to take a copy of all your content from your account prior to termination as we are not able to restore it. For information about how to download a copy of your content please contact support.</p>
<p>Accounts are considered inactive if the most recent Tryst Love Credit was purchased or issued over 12 months (365 days) ago, and there has been no account activity for more than 6 months (180 days). This definition aids in identifying inactive accounts for notification and potential closure if no action is taken within 30 days of notification.</p>
<h3 class="legal__h3">23.3 Consequences of termination</h3>
<p>Upon termination of your account, your right to use the Services will cease immediately.</p>
<p>Upon termination of your account, in accordance with our <a href="/privacy">Privacy Policy</a>, the Platform will remove your profile and photos but we may keep data required to comply with our legal obligations.</p>

<h2 class="legal__h2" id="section-24">24. Governing law</h2>
<p>Our Terms are governed by the laws of the State of Victoria and Australia, without regard to the conflict of law provisions. As a user you agree to submit to the exclusive jurisdiction and venue of the courts located in Melbourne, Australia.</p>
<p>Use of the Service is unauthorised in any jurisdiction that does not give effect to all provisions of the Terms and any linked documents (including our Code of Conduct and policies).</p>

<h2 class="legal__h2" id="section-25">25. General</h2>
<h3 class="legal__h3">25.1 Assignment</h3>
<p>You may not assign your rights under these Terms, or attempt or purport to do so, without our prior written consent (which may be given or withheld in our absolute discretion).</p>
<h3 class="legal__h3">25.2 Force majeure</h3>
<p>Neither party will be liable to the other for any failure to fulfil, or delay in fulfilling, its obligations caused by circumstances outside of its reasonable control.</p>
<h3 class="legal__h3">25.3 Waiver</h3>
<p>If we waive any rights available to us under these Terms on one occasion, this does not mean that we will waive those rights on any other occasion.</p>
<h3 class="legal__h3">25.4 Severability</h3>
<p>If any portions of these Terms are found to be invalid, unenforceable or illegal for any reason, those portions will be excluded to the minimum extent required by the law and the remaining Terms will continue in full force.</p>
<h3 class="legal__h3">25.5 Entire agreement</h3>
<p>These Terms constitute the entire agreement between the parties on its subject matter and supersedes any previous arrangements, agreements, representations, understandings or statements (whether verbally, in writing or in another format).</p>
<h3 class="legal__h3">25.6 Relationship</h3>
<p>The parties are independent contractors and nothing in these Terms creates a relationship of principal/agent, partnership or joint venture.</p>

<h2 class="legal__h2" id="section-26">26. Modifications of Terms</h2>
<p>We reserve the right at our sole discretion to modify or replace the Terms (a "Modification").</p>
<p>Where the Modification results in a positive, neutral or minor detrimental impact on you we may make this Modification immediately without notifying you, except by publishing the amended Terms on the Site.</p>
<p>Where the Modification results in a material detrimental impact on your use of the Services we will notify you of the changes to these Terms at least 60 days prior to the Modification coming into effect, by notice to your account's registered email address or by a notice on the Platform (<strong>Modification Notice Period</strong>).</p>
<p>For non-material Modifications, your continued use of the Site constitutes agreement to our revision of these Terms. As a user you will be able to request previous versions of our Terms of Service from support.</p>
<p>For material Modifications, once we have notified you of the proposed Modification, you may, within 10 days of receipt of that notice, elect to terminate your membership, close your account and stop using the Services. Where you elect to terminate your membership, this will take effect at the end of the Modification Notice Period, unless you would like to terminate and close your account earlier. Where you elect to terminate, we encourage you to use your Tryst Love Credit during the Modification Notice Period (noting that to spend your TLC you must have an active membership). If you do not elect to terminate within the 10 day period, you waive your right to terminate under this Section 26.</p>
<p>You are responsible for reviewing and becoming familiar with any such Modifications. By continuing to use the Platform that will constitute your acceptance of the terms as modified.</p>
    `.trim(),
  },
  'legal-notices': {
    title: 'Legal Notices',
    bodyHtml: `
<p>Please send all legal notices to the address below, including all relevant information to allow our team to respond.</p>
<ul>
  <li><a href="mailto:legal@tryst.link">legal@tryst.link</a></li>
</ul>
<h2 class="legal__h2">DMCA Notices</h2>
<p>If you need to send us a DMCA Takedown Notice, please make sure you include everything that we need to action it. <a href="/en-gb">Refer to our article about sending a good, actionable, DMCA Notice</a>.</p>
    `.trim(),
  },
  'anti-exploitation': {
    title: 'Anti-Exploitation Policy',
    updated: '2022-08-01',
    bodyHtml: `
<p>Tryst.link is vehemently against all forms of exploitation and harm.</p>
<p>Modern slavery, <a href="https://www.opendemocracy.net/en/beyond-trafficking-and-slavery/dont-call-it-sex-trafficking/" target="_blank" rel="noreferrer">human and labour trafficking</a> are abhorrent crimes that are often felt by the most vulnerable in our communities such as migrants, people of colour, and members of the LGBTQIA+ community.</p>
<p>Tryst.link is committed to acting ethically by promoting a culture that supports harm reduction, human rights, transparency and accountability to all of our business dealings and believe everyone has the right to autonomy, safe working conditions, and to be treated with kindness, dignity and respect.</p>

<h2 class="legal__h2">Working towards fighting exploitation on and offline</h2>
<p>Tryst.link actively works towards fighting exploitation on and offline by:</p>

<h3 class="legal__h3">Informed Consent</h3>
<p>This platform does not target or intend to target anyone under the age of 18, nor does it allow users under the 18 to advertise on the platform.</p>

<h3 class="legal__h3">Supporting organisations based in harm reduction and fact</h3>
<p>As an organisation working with marginalised individuals, we feel we have a responsibility to provide real world support beyond simply "raising awareness" or giving money to a hotline.</p>
<p>We provide our expertise and financial support to organisations that base their work on the <a href="https://harmreduction.org/about-us/principles-of-harm-reduction/" target="_blank" rel="noreferrer">principals of harm reduction</a> and who are active on the ground, <a href="https://harmreduction.org/issues/sex-work/" target="_blank" rel="noreferrer">providing support to those as risk of exploitation</a>. We also support groups that work towards legislative changes that are proven to reduce exploitation such as the decriminalisation of sex work and the SAFE sex work act.</p>

<h3 class="legal__h3">Community Driven Policy</h3>
<p>Tryst.link actively works with experts, advocates and members of our community based in anti-human trafficking, anti-exploitation, and human rights to produce the best possible policy outcomes for our users. Our policies are informed by credible research from well respected authoritative organisations such as the World Health Organisation, Amnesty International and Freedom Network USA.</p>

<h3 class="legal__h3">Active moderation</h3>
<p>We hire directly from our community to ensure that moderation decisions are approached with a nuanced understanding of the unique challenges, circumstances and sensitivities our users face and can provide appropriate support.</p>

<h3 class="legal__h3">Decriminalisation of sex work prevents trafficking and abuse</h3>
<p>We support the full decriminalisation of sex work as an approach to building resilience against trafficking for sexual exploitation. While it is often presented as an option, <a href="https://www.opendemocracy.net/en/beyond-trafficking-and-slavery/false-promise-of-nordic-model-of-sex-work/" target="_blank" rel="noreferrer">the Nordic Model</a> (also known as the Swedish Model, <a href="https://decriminalizesex.work/why-decriminalization/briefing-papers/debunking-the-entrapment-model/" target="_blank" rel="noreferrer">the Entrapment Model</a>, the Equality Model or the decriminalisation of ONLY sex workers but not their clients) is not decriminalisation. These models cause harm and perpetuate discrimination and stigma against both sex workers and victims of exploitation.</p>
<p>You can read more about the need to advocate for full decriminalisation of sex work and the need to establish clear legal distinctions between consensual sex work and crimes like human trafficking over at <a href="https://www.freedomunited.org/trafficking-sexual-exploitation" target="_blank" rel="noreferrer">Freedom United USA</a>, <a href="https://www.amnesty.org/en/documents/pol30/4062/2016/en/" target="_blank" rel="noreferrer">Amnesty International</a>. Further information can be found in the linked resources at the end of this document.</p>

<h3 class="legal__h3">Report Policy Violation</h3>
<p>If you suspect a user, us, team, contractors, or any third party doing business on our behalf has violated this policy, please contact legal@tryst.link.</p>
<p>We will coordinate with relevant stakeholders to investigate, and if the report is substantiated, corrective action will be taken, including but not limited to termination and legal action.</p>

<h2 class="legal__h2">Resources</h2>
<ul>
  <li><a href="https://www.freedomunited.org/trafficking-sexual-exploitation/" target="_blank" rel="noreferrer">Trafficking for sexual exploitation</a> explainer by Freedom Unlimited</li>
  <li><a href="https://decriminalizesex.work/why-decriminalization/briefing-papers/human-trafficking-and-sex-work/" target="_blank" rel="noreferrer">Human trafficking and sex work</a> video by Decriminalize Sex Work</li>
  <li><a href="https://www.hrw.org/news/2019/08/07/why-sex-work-should-be-decriminalized" target="_blank" rel="noreferrer">Why sex work should be decriminalized</a> by Human Rights Watch</li>
  <li><a href="https://www.opendemocracy.net/en/beyond-trafficking-and-slavery/decriminalise-sex-work-prevent-trafficking-and-abuse/" target="_blank" rel="noreferrer">Decriminalise sex work to prevent trafficking and abuse</a> by openDemocracy</li>
  <li><a href="https://scarletalliance.org.au/library/briefing_paper_full_decrim" target="_blank" rel="noreferrer">Full decriminalisation of sex work in Australia [PDF]</a> briefing paper by Scarlet Alliance, the Australian Sex Workers Association</li>
  <li><a href="https://journalofethics.ama-assn.org/article/decreasing-human-trafficking-through-sex-work-decriminalization/2017-01" target="_blank" rel="noreferrer">Decreasing human trafficking through sex work decriminalization</a> by the American Medical Association's Journal of Ethics</li>
</ul>
    `.trim(),
  },
  privacy: {
    title: 'Privacy Policy',
    bodyHtml: `
<h2 class="legal__h2" id="section-1">1. Who are we and what do we do?</h2>
<p>Hello! We're jumping with joy to see you have decided to use our Tryst.link services and products (which we will refer to as the "Services" or the "Platform").</p>
<p>Tryst.link is designed, developed and delivered as an Assembly Four Pty Ltd (<abbr title="Australian Business Number">ABN</abbr> 42 625 731 008) project based out of Melbourne, Australia. We are a collective of sex workers and technologists dedicated to empowering the communities we serve. We build technological solutions for sex workers – in collaboration with them.</p>
<p>Privacy is important to us and it's our policy to respect your privacy for any information we may collect across our website, Tryst.link, and any services we may own and operate.</p>

<h2 class="legal__h2" id="section-2">2. About this Privacy Policy</h2>
<p>This Privacy Policy describes the information Assembly Four Pty Ltd (<abbr title="Australian Business Number">ABN</abbr> 42 625 731 008) ("Assembly Four", "we", "us", "our") collects, how we use it, how we store it and whom it is shared with.</p>
<p>Please read the following Privacy Policy to understand how we collect, use, disclose, store, handle and protect your personal information. We seek to comply with relevant laws, including but not limited to:</p>
<ul>
  <li>in Australia – the <em>Privacy Act 1988</em> (Cth) (<strong>Privacy Act</strong>), Australian Privacy Principles (<strong>APPs</strong>) and other relevant privacy legislation;</li>
  <li>in Europe – the <em>EU General Data Protection Regulation</em> (<strong>EU GDPR</strong>) and other relevant privacy laws;</li>
  <li>in the United Kingdom – the <em>UK General Data Protection Regulation</em> (<strong>UK GDPR</strong>), the <em>Data Protection Act 2018</em> (UK) and other relevant privacy laws.</li>
</ul>
<p>We hope that this policy will help you make an informed decision about our personal information handling practices.</p>
<p>If you are under the age of 18, you are not permitted to use our Platform and Services. We do not direct or advertise our Services to anyone under the age of 18 and the age of majority. Hence, we do not knowingly collect personal information from anyone under 18 and the age of majority.</p>
<p>If you have any issues, questions or concerns with our Privacy Policy, please contact us through hello@tryst.link. Please be advised that any explanation we provide cannot be considered legal advice.</p>
<p>By using Tryst.link, you are agreeing to the <a href="/terms">Terms of Service</a>, <a href="/advertising-policy">Advertising Policy</a>, <a href="/code-of-conduct">Code of Conduct</a>, and <a href="/privacy">Privacy Policy</a>.</p>

<h2 class="legal__h2" id="section-3">3. What is personal information?</h2>
<h3 class="legal__h3">Personal information</h3>
<p>Privacy and data protection laws around the world define 'personal information' (often also called 'personal data') differently, but generally speaking, this means any information relating to an identified or identifiable person.</p>
<p>In this Privacy Policy, 'personal information' has the meaning set out in the Australian Privacy Act, unless you are located in another jurisdiction, and then the equivalent definition under the privacy laws of that jurisdiction applies:</p>
<ul>
  <li>under the Australian Privacy Act, 'personal information' means information or an opinion about an identified individual or an individual who is reasonably identifiable, whether the information or opinion is true or recorded in a material form or not; and</li>
  <li>under the EU GDPR and UK GDPR, 'personal data' means any information relating to an identified or identifiable natural person (a 'data subject').</li>
</ul>
<h3 class="legal__h3">Sensitive Information</h3>
<p>Some types of personal information are classified as 'sensitive information', 'special category data' or 'health information'. These types of information are subject to additional protection under privacy laws.</p>
<p>This category of information may include information about your racial or ethnic origin, sexual preferences, religious or philosophical beliefs or your health information. Your health information includes information about your health status (including any disability or illness).</p>
<p>We only collect and use your sensitive or health information where you have provided your consent to do so, where we are required or authorised by or under law to do so (including under applicable privacy legislation).</p>

<h2 class="legal__h2" id="section-4">4. What information do we collect?</h2>
<p>The types of personal information we collect about you will depend on why we are collecting the information and the nature of your interaction with our Services. This includes:</p>
<ul>
  <li>photo identity and age verification data (ID type (such as passport or driver licence), date of birth, and biometric information including images of the face, photo with sign "I am signing up for tryst.link");</li>
  <li>profile text and images. Given the nature of Tryst.link, this may include:
    <ul>
      <li>your sensitive or health information, including your sexual orientation or preferences and racial or ethnic origin;</li>
      <li>your social media handles and details; and</li>
      <li>images;</li>
    </ul>
  </li>
  <li>your working name;</li>
  <li>your gender and pronouns;</li>
  <li>your base hourly rate;</li>
  <li>your home location;</li>
  <li>your IP Address;</li>
  <li>your device type;</li>
  <li>your username;</li>
  <li>your email address;</li>
  <li>credit card or other payment information; and</li>
  <li>your phone number (if provided).</li>
</ul>
<p>We also collect information about you automatically when you use our Services, as well as from third parties. This is explained more in Section 5 '<em>How do we collect your information?</em>' below.</p>

<h2 class="legal__h2" id="section-5">5. How do we collect your information?</h2>
<p>There are three basic ways we collect your information:</p>
<ul>
  <li>information you choose to give us;</li>
  <li>information we receive automatically when you use our services; and</li>
  <li>information we receive from third parties.</li>
</ul>
<p>Where you consent to our use of personal information about you for a specific purpose, you have the right to change your mind at any time (but this will not affect any processing that has already taken place).</p>
<h3 class="legal__h3">Information you choose to give us</h3>
<p>When you interact with our Services, we collect the information that you choose to share with us. <a href="/en-gb">You can read more about our data retention policies in our data handling explainer</a>.</p>
<p>Most of our Services require you to create an account, so we may need to collect information for compliance purposes and to enable features. The categories of personal information we collect directly from you are set out above in Section 2 ('<em>What information do we collect?</em>').</p>
<h3 class="legal__h3">Information we automatically receive when you use our Services</h3>
<p>When you use our Services, we collect information about which of those Services you've used and how you've used them. For example, we know you have searched for certain terms, viewed content, and posted a comment.</p>
<p>The types of information we collect when you use our Services include:</p>
<ul>
  <li>how you interact with the Services, such as which pages, what categories you browse and what pages you consult;</li>
  <li>how you communicate with the other users, such as the time, date, sender, recipient of a message, the number of messages you exchange with other users. For clarity, we do not access the content of your messages;</li>
  <li>device-specific information, such as the hardware model, operating system version, unique device identifiers, browser type, language, wireless network, and mobile network information;</li>
  <li>information about your location;</li>
</ul>
<p>We may use cookies and other technologies, such as web beacons, web storage, and unique device identifiers, to collect information about your activity, browser, and device. All of our cookies are self-hosted and include provider-facing analytics, web analytics cookies, feature flags, algorithm shuffle seed number, search preferences and anti-fraud cookies. For more information about cookies, and how to disable cookies, visit <a href="https://www.allaboutcookies.org" target="_blank" rel="noreferrer">www.allaboutcookies.org</a>.</p>
<h3 class="legal__h3">Information we receive from third parties</h3>
<p>We may collect information that other users provide about you when they use our Services. For example, if another user has referred you to our Services we may combine the information we collect from that user with other information we have collected about you. We may also obtain information from other third-party sources and combine that with the information we collect through our Services.</p>

<h2 class="legal__h2" id="section-6">6. Why do we collect your information and how do we use it?</h2>
<p>We may collect, hold, use and disclose information for the following purposes and personal information will not be further processed in a manner that is incompatible with these purposes:</p>
<ul>
  <li>to enable you to customise or personalise your experience of our Platform and websites;</li>
  <li>to enable you to access and use our Platform and websites, associated applications and associated social media platforms;</li>
  <li>to contact and communicate with you;</li>
  <li>for internal record keeping and administrative purposes;</li>
  <li>for billing, analytics, market research and business development, including to operate and improve our Platform and websites, associated applications and associated social media platforms;</li>
  <li>for advertising and marketing, including to send you promotional information about our products and services and information about third parties that we consider may be of interest to you;</li>
  <li>to verify your identity, age and prevent fraud or other unauthorised or illegal activity; and</li>
  <li>to comply with our legal obligations and resolve any disputes that we may have.</li>
</ul>
<p>In some cases, we process identifiers and will use third party service providers to process biometric information for the purpose of verifying your identity.</p>
<p>We may also store some information locally on your device. For example, we may store information as local cache so that you can view content faster while consuming less bandwidth. If you wish to delete this information, please refer to your web browser documentation.</p>
<h3 class="legal__h3">Lawful basis</h3>
<p>We will process your personal information lawfully, fairly and in a transparent manner, in accordance with applicable privacy laws.</p>
<p>Where you are located in Europe or the United Kingdom, we will only use personal data about you if we have a lawful basis to do so. The lawful bases we rely on to process your data are as follows:</p>
<ul>
  <li>where you have given us your consent;</li>
  <li>where processing of your personal information is necessary for the performance of a contract with you;</li>
  <li>to meet our legal obligations; and</li>
  <li>to pursue our legitimate business interests, including providing our Platform and Services, fraud prevention, and managing our relationship with our customers and service providers.</li>
</ul>
<p>Where we process special categories of personal data, we will additionally ensure that a valid condition under Article 9(2) of the EU GDPR or UK GDPR applies.</p>

<h2 class="legal__h2" id="section-7">7. Automated Decision-Making</h2>
<p>Assembly Four is committed to the responsible use of automated decision-making technologies. We may use personal information to support our operations, delivery of our services and decision-making.</p>
<p>Specifically, we use information about your access and use of our services (such as IP addresses) to detect and prevent fraud and ensure trust in our Platform and Services (a 'trust signal'). Where a trust signal indicates actual or attempted fraudulent activity, we will review the specific circumstances and take steps to address or prevent this fraud. This may include suspending, blocking, terminating or limiting your access to our Platform and Services.</p>

<h2 class="legal__h2" id="section-8">8. Direct Marketing</h2>
<p>We may from time to time send you direct marketing communications (either through mail, SMS or email), including any news and exclusive offers, promotions, events, or information about our products and services you may be interested in.</p>
<p>You may opt-out of receiving direct marketing communications at any time. To unsubscribe from our email database or opt-out of communications (including marketing communications), please contact us at <em>hello@tryst.link</em> or opt-out using the opt-out facilities provided in the communication.</p>

<h2 class="legal__h2" id="section-9">9. Disclosure of personal information to third parties</h2>
<p>We may disclose personal information to:</p>
<ul>
  <li>third party service providers and processors for the purpose of enabling them to provide their services to us. This includes IT service providers, age verification services, data storage, web-hosting and server providers, debt collectors, maintenance or support providers, marketing or advertising providers, professional advisors and payment systems operators;</li>
  <li>our employees, contractors and/or related entities; and</li>
  <li>courts, tribunals, regulatory authorities and law enforcement officers, as required by law, in connection with any actual or prospective legal proceedings, or in order to establish, exercise or defend our legal rights.</li>
</ul>

<h2 class="legal__h2" id="section-10">10. International transfers of personal information</h2>
<p>We may disclose your personal information to overseas recipients, such as to our related bodies corporate and service providers located overseas in order to provide our Services and Platform, and to obtain services connected with our business.</p>
<p>These overseas recipients are located in Estonia, the United Kingdom, the United States, Australia, Canada, Switzerland, Germany, Netherlands, Denmark and Finland.</p>
<h3 class="legal__h3">Safeguards and disclosing or storing personal information overseas</h3>
<p>Where we disclose or store personal information overseas, we will do so in a manner that complies with applicable privacy laws. This includes taking steps to ensure that the recipient maintains adequate privacy and data security and practices to manage and secure personal information, in accordance with applicable privacy requirements. These measures may include:</p>
<ul>
  <li>ensuring your personal information is transferred to recipients in jurisdictions that have comparable privacy protections or an 'adequacy decision.' For example, for transfers outside of the European Union or United Kingdom, to jurisdictions that the European Commission or United Kingdom government has determined offer adequate protection of your personal information. A list of countries that the European Commission has issued an 'adequacy decision' is available here: <a href="https://commission.europa.eu/law/law-topic/data-protection/international-dimension-data-protection/adequacy-decisions_en" target="_blank" rel="noreferrer">commission.europa.eu</a>; and</li>
  <li>entering into enforceable contractual arrangements with the overseas recipients to ensure that any personal information disclosed overseas remains adequately protected. We will ensure that any transfer of personal information from countries in the European Economic Area (EEA) to countries outside the EEA will be protected by appropriate safeguards, for example by using standard data protection clauses approved by the European Commission, the use of binding corporate rules or other legally accepted means.</li>
</ul>

<h2 class="legal__h2" id="section-11">11. Biometric Information</h2>
<p>To help keep our Platform and Services safe, we engage third party service providers to verify your identity, your age and the authenticity of the identification documents you provide to us, using facial recognition technology. This technology creates a mathematical representation of your facial features from a live scan of your face, your selfie, and the government-issued identification document you submit.</p>
<p>Where applicable, we may process your biometric information to:</p>
<ul>
  <li>confirm that you are a real, living person and to prevent the use of methods that would allow someone to represent themselves as another person;</li>
  <li>match your selfie against the government-issued identification document you submit, so as to help ensure that nobody is impersonating you; and</li>
  <li>help confirm your age.</li>
</ul>
<p>We will ask you to provide your consent to the processing of your biometric information, and you may withdraw that consent at any time (but this will not affect the lawfulness of any collection, use, processing or disclosure that took place before you withdrew it). This Privacy Policy may not always reflect the privacy practices of these third party service providers, and we therefore encourage you to review their privacy notices and terms and conditions.</p>

<h2 class="legal__h2" id="section-12">12. Business Transfers</h2>
<p>If we or our assets are acquired, or in the unlikely event that we go out of business or enter bankruptcy, we would not include your data among the assets transferred to any parties who acquire us without consent. You acknowledge that such transfers may occur, and that any parties who acquire us may continue to use your personal information with your expressed consent or as permitted under applicable laws.</p>

<h2 class="legal__h2" id="section-13">13. Data Protection, Storage and Retention</h2>
<h3 class="legal__h3">How do we protect your personal information?</h3>
<p>We implement reasonable measures to protect and safeguard your personal information from misuse, loss, theft and unauthorised access, modification or disclosure. Our Platform and Services are designed in ways to keep your data as safe and private as possible.</p>
<p>We maintain a range of security measures to protect your information, including encrypting your data, applying access control measures and minimising the information we hold about you. For more information about our security practices please see '<a href="/en-gb">how do you keep my data safe</a>'.</p>
<p>However, that being said, no method of electronic transmission or storage is 100% secure and we cannot guarantee absolute data security. Due to the fact that the Internet is inherently insecure, we cannot guarantee the security of transmission of personal information disclosed to us online. Accordingly, you transmit your personal information to us online at your own risk and are encouraged to exercise care in sending personal information via the internet.</p>
<p>Please notify us immediately if you know or reasonably suspect that your personal information has been subject to any data breach, breach of security or other unauthorised activity.</p>
<h3 class="legal__h3">How do we store your personal information?</h3>
<p>We store your personal information on encrypted servers located in the European Union.</p>
<p>With respect to credit card information specifically, we do not store any credit card numbers on our servers, we simply transmit them over to our trusted payment provider via encrypted means, following the industry standards, including 3DSecure2 where available from the card issuer.</p>
<h3 class="legal__h3">How long do we keep your personal information?</h3>
<p>We don't keep personal information for longer than is necessary and are committed to keeping as little user data as possible. Generally, we will retain your personal information for the period necessary for the purposes for which your personal information was collected (as outlined in this Privacy Policy). For example, we keep your personal information while you have an active account with us. Once an account has been marked as inactive or has been closed, we will delete eligible account data within 90 days.</p>
<p>Where you request deletion of your information, we delete all your profile information, including photos. We also delete verification information once we have completed a verification check (usually within 24 hours).</p>
<p>Where required by law, we will retain your personal information to comply with our legal obligations (such as payment processor compliance, financial record keeping, etc).</p>
<p>For more information about our data retention and deletion practices, please see <a href="/en-gb">how we keep data safe</a>.</p>

<h2 class="legal__h2" id="section-14">14. Your rights and controlling your personal information</h2>
<h3 class="legal__h3">Individuals located in Australia</h3>
<p>If you are located in Australia you may have the following rights:</p>
<ul>
  <li>you may choose not to provide us with your personal information, or use a pseudonym when engaging with us or our Services. If you choose to do so, we will let you know how this affects your use of our Platform and Services (if applicable);</li>
  <li>you may request details or a copy of the personal information that we hold about you. To do so, please contact us using the contact details below. Where possible, we will provide this information in CSV format or other easily readable machine format; and</li>
  <li>if you believe that any information we hold about you is inaccurate, out of date or incomplete, you may request that we correct this issue by contacting us using the details below. Where we agree that the information needs to be corrected, we will update it. If we do not agree, you can request that we make a record of your correction request with the relevant information.</li>
</ul>
<h3 class="legal__h3">Individuals located in the EU and United Kingdom</h3>
<p>If you are located in Europe or the United Kingdom, you may have the following rights:</p>
<ul>
  <li>the right to access, rectify or update the personal information we hold about you;</li>
  <li>the right to request erasure of personal data we hold about you, for example if the personal data is no longer necessary to provide services to you (i.e. the 'right to be forgotten');</li>
  <li>the right to require us to stop using all or some of your personal data (for example, if we no longer have a legal right to keep using it) or to restrict our use of your personal data (for example, if you consider that the personal data we hold about you is inaccurate or if it is unlawfully held);</li>
  <li>the right to data portability. In some circumstances you have the right to be provided with a copy of the personal data we hold about you in a structured, machine-readable and commonly used format;</li>
  <li>the right to object. You may object to your personal data being processed in certain circumstances, where this processing is occurring for direct marketing purposes, or where the processing is occurring on the lawful bases of 'legitimate interests' or a 'public task';</li>
  <li>the right not to be subject to a decision based solely on automated decision making, which produces legal effects concerning you or similarly significantly affects you; and</li>
  <li>the right to withdraw consent. You may withdraw your consent at any time where we relied on your consent to process your personal data.</li>
</ul>
<p>We may ask you to provide suitable identification when you seek to exercise any of these rights. Please contact us at hello@tryst.link if you are seeking to exercise any of these rights.</p>

<h2 class="legal__h2" id="section-15">15. Third-party and external sites</h2>
<p>Our Platform or website(s) may link to external sites that are not operated by us. Please be aware that we have no control over the content and policies of those sites and cannot accept responsibility or liability for their respective privacy practices.</p>

<h2 class="legal__h2" id="section-16">16. Changes to this policy</h2>
<p>At our discretion, we may change our privacy policy to reflect our current privacy handling practices. We will take reasonable steps to let users know about changes via our Platform or website(s). Your continued use of this site after any changes to this policy will be regarded as acceptance of our practices around privacy and personal information.</p>
<p>If we make a significant change to our personal information handling practices which requires you to provide your consent, for example changing a lawful basis on which we process your personal information, we will ask you to re-consent.</p>

<h2 class="legal__h2" id="section-17">17. Questions or complaints?</h2>
<p>If you believe that we have breached a relevant privacy or data protection law and wish to make a complaint, please contact our Data Controller Officer and Data Protection Officer at legal@tryst.link and provide us with full details of the alleged breach. We will promptly investigate your complaint and respond to you, in writing, setting out the outcome of our investigation and the steps we will take to deal with your complaint.</p>
<p>If you consider your concerns have not been resolved satisfactorily by us, you also have the right to contact a regulatory body or data protection authority in relation to your complaint, and can contact:</p>
<ul>
  <li>if you are located in Australia - the Office of the Australian Information Commissioner on 1300 363 992 or visit their website at <a href="https://www.oaic.gov.au/" target="_blank" rel="noreferrer">www.oaic.gov.au</a>;</li>
  <li>if you are located in the United Kingdom – the Information Commissioner's Office on 0303 123 1113 or visit their website at <a href="https://ico.org.uk/" target="_blank" rel="noreferrer">www.ico.org.uk</a>; and</li>
  <li>if you are located in the European Union – your local data protection authority: <a href="https://edpb.europa.eu/about-edpb/board/members_en" target="_blank" rel="noreferrer">www.edpb.europa.eu/about-edpb/board/members_en</a>.</li>
</ul>

<h2 class="legal__h2" id="privacy-contacts">Privacy Contacts</h2>
<p>Data Controller Officer and Data Protection Officer</p>
<p>Tryst - an Assembly Four Pty Ltd project</p>
<p>legal@tryst.link</p>
    `.trim(),
  },
}

/* ------------------------------------------------------------------ */
/* Report profile page (/reports/new?profile_id=…&type=…)              */
/* ------------------------------------------------------------------ */
type ReportReason = { label: string; type: string; href?: string }

const REPORT_REASONS: ReportReason[] = [
  { label: 'Content or photos are stolen', type: 'stolen_content' },
  { label: 'Content is offensive or breaches Tryst policies', type: 'policy_breach' },
  { label: 'This profile is impersonating someone else', type: 'impersonation' },
  { label: 'These contact details belong to me or someone I know', type: 'contact_details' },
  { label: 'Report a scam, make a complaint, or report behaviour that breaches the Assembly Four Code of Conduct', type: 'behaviour' },
  { label: 'This is my account but I can no longer access it', type: 'account_recovery', href: '/support/new?type=account_recovery' },
]

const REPORT_TYPE_INTRO: Record<string, string> = {
  stolen_content: "Tell us about the stolen content. We take copyright and image theft very seriously.",
  policy_breach: "Tell us which Tryst policy this profile is breaching, and include as much detail as possible.",
  impersonation: "If this profile is pretending to be someone else, let us know. We may ask for proof of identity.",
  contact_details: "If the contact details on this profile belong to you (or someone you know), tell us so we can review and remove them.",
  behaviour: "Report a scam, complaint, or conduct breach. Our Trust & Safety team will investigate.",
}

function ReportPage({
  profileId,
  type,
  go,
  onNotice,
}: {
  profileId?: string
  type?: string
  go: (path: string) => void
  onNotice: (m: string) => void
}) {
  const profile = profileId
    ? [...profiles, ...profilesById.values()].find(p => (p.photoUrl || '').includes(`/profiles/${profileId}/`))
    : undefined
  const displayName = profile?.name || 'this profile'

  const nav = (path: string) => (e: ReactMouseEvent) => {
    e.preventDefault()
    go(path)
  }

  const [detail, setDetail] = useState('')
  const [email, setEmail] = useState('')
  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    setDetail('')
    setEmail('')
    onNotice('Report submitted. Thanks — our Trust & Safety team will review it shortly.')
    go('/')
  }

  const reasonParam = (t: string) => `/reports/new${profileId ? `?profile_id=${profileId}&type=${t}` : `?type=${t}`}`

  // Detail form: shown once a type has been chosen
  if (type && REPORT_TYPE_INTRO[type]) {
    return (
      <section className="report-page">
        <div className="report-page__inner">
          <a
            className="report-page__back"
            href={`/reports/new${profileId ? `?profile_id=${profileId}` : ''}`}
            onClick={nav(`/reports/new${profileId ? `?profile_id=${profileId}` : ''}`)}
          >
            ← Back to report reasons
          </a>
          <h1 className="report-page__title">Report {displayName}</h1>
          <p className="report-page__lead">{REPORT_TYPE_INTRO[type]}</p>
          <div className="report-page__notice">
            <p>
              <strong>Note:</strong> Abusing this functionality by making false or misleading reports can result in
              permanent suspension from current and future platforms by Assembly Four.
            </p>
          </div>
          <form onSubmit={onSubmit} className="report-page__form">
            <div className="report-page__field">
              <label htmlFor="report-detail" className="report-page__label">Details</label>
              <textarea
                id="report-detail"
                required
                rows={6}
                maxLength={1000}
                value={detail}
                onChange={e => setDetail(e.target.value)}
                className="report-page__input report-page__input--textarea"
                placeholder="Please describe the issue in as much detail as possible."
              />
            </div>
            <div className="report-page__field">
              <label htmlFor="report-email" className="report-page__label">Your email (optional)</label>
              <input
                id="report-email"
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                className="report-page__input"
                placeholder="So we can follow up with you"
              />
            </div>
            <div className="report-page__actions">
              <button type="submit" className="report-page__submit">Submit report</button>
            </div>
          </form>
        </div>
      </section>
    )
  }

  // Reason-picker list
  return (
    <section className="report-page">
      <div className="report-page__inner">
        <h1 className="report-page__title">Report this profile or content</h1>
        <p className="report-page__lead">
          Help us understand this report, what are you reporting{' '}
          <span className="report-page__who">{displayName}</span> for?
        </p>
        <div className="report-page__notice">
          <p>
            <span className="report-page__notice-icon" aria-hidden="true">ⓘ</span>
            Abusing this functionality by making false or misleading reports can result in permanent suspension from
            current and future platforms by Assembly Four.
          </p>
        </div>
        <ul className="report-page__list">
          {REPORT_REASONS.map(r => {
            const href = r.href ?? reasonParam(r.type)
            return (
              <li key={r.type}>
                <a className="report-page__item" href={href} onClick={nav(href)}>
                  <span>{r.label}</span>
                  <span className="report-page__chevron" aria-hidden="true">›</span>
                </a>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* Message profile page (/<cat>/<slug>/message)                        */
/* Real Tryst requires auth here; non-auth users are redirected to    */
/* the external login domain that the backend team owns.               */
/* ------------------------------------------------------------------ */
function MessagePage({ profileHref }: { profileHref: string }) {
  useEffect(() => {
    const target = `${profileHref}/message`
    window.location.href = `${LOGIN_URL}?return_to=${encodeURIComponent(target)}`
  }, [profileHref])
  return null
}

function LegalPage({ slug }: { slug: string }) {
  const page = LEGAL_PAGES[slug]
  if (!page) {
    return (
      <section className="trystfaq">
        <div className="trystfaq__hero">
          <div className="trystfaq__container">
            <div className="trystfaq__hero-row">
              <h1>Page not found</h1>
            </div>
          </div>
        </div>
        <div className="trystfaq__band">
          <div className="trystfaq__container">
            <p style={{ textAlign: 'center' }}>Sorry, this legal page has not been published yet.</p>
          </div>
        </div>
      </section>
    )
  }
  return (
    <section className="trystfaq">
      <div className="trystfaq__hero">
        <div className="trystfaq__container">
          <div className="trystfaq__hero-row">
            <h1>{page.title}</h1>
          </div>
        </div>
      </div>
      <div className="trystfaq__band">
        <div className="trystfaq__container">
          <article className="legal" dangerouslySetInnerHTML={{ __html: page.bodyHtml }} />
          {page.updated && <p className="legal__updated">Last updated: {page.updated}</p>}
        </div>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* The beginnings of Tryst (node 27:7564)                              */
/* ------------------------------------------------------------------ */
type LocationCity = { name: string; href: string }
type LocationRegion = { name: string | null; href: string | null; cities: LocationCity[] }
type LocationCountry = { name: string; href: string; regions: LocationRegion[] }
type LocationContinent = { id: string; name: string; countries: LocationCountry[] }
import locationsData from './locations.json'

function LocationsPage({ go }: { go: (path: string) => void }) {
  const continents = locationsData as LocationContinent[]
  const jump = (id: string) => (e: ReactMouseEvent) => {
    e.preventDefault()
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
  }
  const nav = (path: string) => (e: ReactMouseEvent) => {
    e.preventDefault()
    go(path)
  }
  return (
    <section className="locations-page">
      <div className="locations-page__hero">
        <div className="wrap-1320">
          <h1>Tryst around the world</h1>
        </div>
      </div>
      <nav className="locations-page__jumpbar">
        <div className="wrap-1320 locations-page__jumpbar-inner">
          <span className="locations-page__jumpbar-label">Jump to</span>
          {continents.map(c => (
            <a key={c.id} className="locations-page__jumplink" href={`#${c.id}`} onClick={jump(c.id)}>{c.name}</a>
          ))}
        </div>
      </nav>
      {continents.map(continent => (
        <section className="locations-page__continent" key={continent.id}>
          <div className="wrap-1320">
            <h2 id={continent.id} className="locations-page__continent-title">{continent.name}</h2>
            {continent.countries.map(country => (
              <div className="locations-page__country" key={country.href}>
                <div className="locations-page__country-head">
                  <h3>{country.name}</h3>
                  <a className="locations-page__view-all" href={country.href} onClick={nav(country.href)}>View all in {country.name}</a>
                </div>
                <div className="locations-page__regions">
                  {country.regions.map((region, idx) => (
                    <div className="locations-page__region" key={region.name ?? `${country.href}-${idx}`}>
                      {region.name && region.href && (
                        <div className="locations-page__region-head">
                          <h4>{region.name}</h4>
                          <a className="locations-page__view-all" href={region.href} onClick={nav(region.href)}>View all</a>
                        </div>
                      )}
                      <ul className="locations-page__city-list">
                        {region.cities.map(city => (
                          <li key={city.href}><a href={city.href} onClick={nav(city.href)}>{city.name}</a></li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      ))}
      <div className="locations-page__artwork">
        <img
          src="https://discovery.tryst.a4cdn.org/packs/static/images/tryst-exoticcancer-0de86512fee43662c172.png"
          alt="Exchange"
          loading="lazy"
        />
        <p>
          Artwork by{' '}
          <a href="https://www.exoticcancer.com" target="_blank" rel="noreferrer noopener">Exotic Cancer</a>
        </p>
      </div>
    </section>
  )
}

type MembershipTier = {
  name: string
  priceEur: number
  priority: string
  homeBases: number
  photos: number
  tours: number
  trial?: boolean
  photoAnalytics: boolean
}

const MEMBERSHIP_TIERS: MembershipTier[] = [
  { name: 'Basic', priceEur: 35, priority: 'Normal', homeBases: 1, photos: 16, tours: 1, photoAnalytics: false },
  { name: 'Standard', priceEur: 75, priority: 'Boosted', homeBases: 1, photos: 24, tours: 5, trial: true, photoAnalytics: true },
  { name: 'Premium', priceEur: 100, priority: 'Premium', homeBases: 1, photos: 32, tours: 10, photoAnalytics: true },
  { name: 'Premium+', priceEur: 150, priority: 'Premium+', homeBases: 3, photos: 40, tours: 10, photoAnalytics: true },
]

const CURRENCY_RATES: Record<string, { label: string; rate: number }> = {
  USD: { label: 'USD$', rate: 1.082 },
  CAD: { label: 'CAD$', rate: 1.559 },
  AUD: { label: 'AUD$', rate: 1.668 },
}

/* ------------------------------------------------------------------ */
/* Blog post: /blog/{slug}                                              */
/* ------------------------------------------------------------------ */
type BlogPost = {
  title: string
  heroImage: string
  bodyHtml: string
}

const BLOG_POSTS: Record<string, BlogPost> = {
  'best-backpage-alternatives-that-real-escorts-actually-use-written-by-an-escort': {
    title: 'The best Cityxguide / Backpage Alternatives that escorts, like me, actually use!',
    heroImage: 'https://tryst-blog-assets.a4cdn.org/2019/10/Best-Backpage-Alternatives-1.png',
    bodyHtml: `
<p>In 2018, the <a href="https://www.vice.com/en_us/article/vbxqv3/backpage-sex-trafficking-texas-carl-ferrer" target="_blank" rel="noreferrer">U.S department of justice seized and shutdown Backpage.com</a>, as well as it's affiliates. In an instant, thousands of escorts, massage therapists, and BDSM providers had no way of finding clients. Since the shut down, a large array of "backpage alternatives" have popped up across the globe, some reliable and some not. We're here to put these so-called alternatives to rest, so you can find workers without the hassle of trawling through scams and fake ads. We came up with the list below by consulting sex worker peer groups as well as sex workers on Switter (<a href="https://assemblyfour.com/switter-public-statement" target="_blank" rel="noreferrer">RIP</a>) and Twitter to understand where they actually post ads. We have not received payment for listing any of the sites below. We want to help both clients and workers find ad platforms which are reputable, reliable and work for them. We've also added a few links to a handful of other adult blogs who have created their own recommendation lists.</p>
<figure class="blog-post__embed">
  <div class="blog-post__video">
    <iframe src="https://www.youtube.com/embed/DPchvgMsjl8?feature=oembed" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen title="Backpage documentary"></iframe>
  </div>
  <figcaption><p>If you would like to know more about what happened to Backpage, we recommend the above mini documentary. We will continue to add to this document.</p></figcaption>
</figure>
<h3>Want to fight back against this type of censorship?</h3>
<p>Unfortunately for sex workers, clients of sex workers and marginalised people globally censorship and discrimination has only worsened since 2018. You can find out more about <a href="/blog/sex-work-online-linguistics-and-censorship/">online censorship for sex workers</a> in this article. While politicians and anti sex/choice groups are hellbent on erasing sexual expression from the internet, it is important to remember there are easy ways you can fight back including:</p>
<ul>
  <li>Understand that <a href="https://decriminalizesex.work/" target="_blank" rel="noreferrer">decriminalisation, not legalisation</a> is what sex workers want. Hundreds of researchers and scientists also advocate for the decriminalisation of sex work as the most effective way to reduce violence against sex workers and victims of exploitation.</li>
  <li>Understand the difference between human trafficking and sex work and countering misinformation such as that which lead to the seizure of Backpage.</li>
  <li>Advocate for the decriminalisation and destigmatisation of sex work, sex workers and their clients. Hold politicians to account when they pass harmful legislation. Counter misinformation about sex work and sex workers online.</li>
</ul>
<hr/>
<h2>1. <a href="/">Tryst.link</a></h2>
<p><strong>Workers ranging from: approx. $200 - $1100 per hour</strong></p>
<p>Voted #1 on Pleasure Seeker</p>
<p><strong>Pros:</strong></p>
<ul>
  <li>Second largest escort directory globally</li>
  <li>Ability to search by price, location etc.</li>
  <li>Ability to favorite and save providers</li>
  <li>All workers are verified and matched to the pictures in their profile</li>
  <li>Built by sex workers and professional software engineers</li>
  <li>International user base</li>
  <li>Available now function</li>
  <li>Excellent support</li>
  <li>Sex worker community blog</li>
  <li>TLC donation matching program</li>
  <li>Promotes workers on social media</li>
  <li>In-platform messaging system</li>
  <li>Cheap or free to have a live verified ad</li>
</ul>
<p><strong>Cons:</strong></p>
<ul>
  <li>Does not have reviews</li>
  <li>Small team (but very nice!)</li>
  <li>Member dashboard a little busy, but we're on working on it</li>
</ul>
<figure><img src="https://tryst-blog-assets.a4cdn.org/2022/09/tryst-link.png" alt="tryst-link" loading="lazy" /></figure>
<hr/>
<h2>2. <a href="https://www.slixa.com/" target="_blank" rel="noreferrer">Slixa</a></h2>
<p><strong>Workers ranging from: approx $500 - $2000 per hour</strong></p>
<p><strong>Pros:</strong></p>
<ul><li>Has excellent support</li><li>Promotes workers on Twitter</li><li>Modern layout</li><li>Has community blog</li></ul>
<p><strong>Cons:</strong></p>
<ul><li>Is expensive for providers to post ads</li><li>Only really caters to "high end providers"</li><li>Does not have reviews</li><li>Only has traffic in some cities</li></ul>
<figure><img src="https://tryst-blog-assets.a4cdn.org/2022/09/slixa--1-.png" alt="Slixa" loading="lazy" /></figure>
<hr/>
<h2>3. <a href="https://preferred411.com/" target="_blank" rel="noreferrer">P411</a></h2>
<p><strong>Workers ranging from: approx. $400 - $1100 per hour</strong></p>
<p><strong>Pros:</strong></p>
<ul><li>All of the users are verified with ID</li><li>Has an established user base of escorts and clients</li><li>Operates on an "okay" system</li></ul>
<p><strong>Cons:</strong></p>
<ul><li>Can be a lengthy process to sign up for</li><li>Prioritises paid links in header and menu over provider ads</li></ul>
<figure><img src="https://tryst-blog-assets.a4cdn.org/2019/10/Screen-Shot-2019-10-09-at-9.30.06-pm-1.png" alt="P411" loading="lazy" /></figure>
<hr/>
<h2>4. <a href="https://privatedelights.ch/" target="_blank" rel="noreferrer">Private Delights</a></h2>
<p><strong>Workers ranging from: approx $400 - $1000 per hour</strong></p>
<p><strong>Pros:</strong></p>
<ul><li>You can post reviews</li><li>Sometimes promotes workers on Twitter</li></ul>
<p><strong>Cons:</strong></p>
<ul><li>Hard to find workers</li><li>Not designed well</li><li>Rumoured to not be run by sex workers</li><li>Does not verify all of it's users</li><li>Has been reported for fake profiles</li><li>Is expensive to keep an ad active</li><li>Hosted on Amazon Web Services</li></ul>
<figure><img src="https://tryst-blog-assets.a4cdn.org/2022/09/private-delights--1-.png" alt="Private Delights" loading="lazy" /></figure>
<hr/>
<h2>5. <a href="https://www.eros.com/" target="_blank" rel="noreferrer">Eros</a></h2>
<p><strong>Workers ranging from: approx. $500 - $1100 per hour</strong></p>
<p><strong>Pros:</strong></p>
<ul><li>Is the oldest and most well-known platform</li></ul>
<p><strong>Cons:</strong></p>
<ul><li>Reported terrible customer service</li><li>Is very expensive</li><li>Only really caters to "high end providers"</li><li>Not run by sex workers</li><li>Prioritises paid ads above provider ads</li><li>Hosted behind Cloudflare, who have actively harmed sex workers with the deplatforming of Switter.</li></ul>
<figure><img src="https://tryst-blog-assets.a4cdn.org/2022/09/eros.png" alt="Eros" loading="lazy" /></figure>
<hr/>
<h2>6. <a href="https://leolist.cc/" target="_blank" rel="noreferrer">Leolist</a></h2>
<p><strong>Workers ranging from: approx. $300 - $1100 per hour</strong></p>
<p><strong>Pros:</strong></p>
<ul><li>Ability to search by price and location</li><li>Is one of the oldest and most well-known platforms in Canada</li></ul>
<p><strong>Cons:</strong></p>
<ul><li>Is expensive for providers to post ads</li><li>Has been reported for having fake ads and scams</li><li>Not run by sex workers</li><li>Hosted behind Cloudflare, who have actively harmed sex workers with the deplatforming of Switter.</li></ul>
<figure><img src="https://tryst-blog-assets.a4cdn.org/2022/09/leolist--1-.png" alt="Leolist" loading="lazy" /></figure>
<hr/>
<h2>Sites to avoid as an escort or a client</h2>
<p>Finally we come to the worst of the worst. Below is a list of sites which have been reported by the community for either straight up scamming people, having many fake ads or using bots to drive revenue to their platform. We recommend you do your homework before engaging these sites and reach out to your peers!</p>
<h2>Doublelist</h2>
<p>Does not allow sex workers on the platform. Is reported to be full of fake ads and scammers.</p>
<h2>Bedpage</h2>
<p>Reported to have fake ads and low traffic.</p>
<h2>Yesbackpage / ibackpage / probackpage / backpage.li</h2>
<p>Backpagecredits has a new website, YesBackpage. They were reported to be notorious for scamming and offending escorts and posting fake ads, seems things haven't changed.</p>
<h2>Adult Friend Finder</h2>
<p>Adult Friend Finder is in a similar boat to Bedpage. Known for fake ads and the use of bots.</p>
<h2>For more in depth reviews of each platform plus more:</h2>
<p><strong>More alternatives and reviews:</strong></p>
<ul>
  <li><a href="https://spicedupaffairs.com/backpage-alternatives/" target="_blank" rel="noreferrer">https://spicedupaffairs.com/backpage-alternatives/</a></li>
  <li><a href="https://thevalleyscottblog.com/website-reviews/" target="_blank" rel="noreferrer">https://thevalleyscottblog.com/website-reviews/</a></li>
  <li><a href="https://pleasure-seeker.com/best-hookup-sites/sites-like-backpage/" target="_blank" rel="noreferrer">https://pleasure-seeker.com/best-hookup-sites/sites-like-backpage/</a></li>
  <li><a href="https://www.mssiennacharles.com/blog/backpage-is-dead-need-help" target="_blank" rel="noreferrer">https://www.mssiennacharles.com/blog/backpage-is-dead-need-help</a></li>
</ul>
<p><strong>Resources</strong>:</p>
<ul>
  <li><a href="https://oldprosonline.org/" target="_blank" rel="noreferrer">Old Pros Online</a></li>
  <li><a href="https://decriminalizesex.work/" target="_blank" rel="noreferrer">Decriminalize Sex Work</a></li>
  <li><a href="https://www.satisfactionproject.com/" target="_blank" rel="noreferrer">The Satisfaction Project</a></li>
</ul>
<p><strong>Update:</strong> On June 19th 2020, Backpage alternative Cityxguide was also seized by the Department of Homeland Security, along with it's affiliate sites. As both are so similar in their functionality, the above list is full of great alternatives to Cityxguide as well as Backpage.</p>
    `.trim(),
  },
  'sex-work-resources': {
    title: 'Sex Worker Resources',
    heroImage: 'https://tryst-blog-assets.a4cdn.org/2020/08/Screen-Shot-2020-08-05-at-12.20.57-pm.png',
    bodyHtml: `
<p>We strongly believe that having the ability to make decisions about our bodies and sexual lives is a fundamental human right. It has been around for as long as human society has existed. But alongside sex work, even in our modern world, is a deep tradition of oppression.</p>
<p>At Tryst, we believe strongly that sex workers deserve safety and protection, that sex work itself needs to be decriminalised and that sex workers need strong representation in spheres of power. We also recognise that LGBTIQA+ communities, disabled communities and communities of colour are disproportionately represented in vulnerable sex work arenas. It is absolutely vital, that as a business for and by sex workers, that we participate in the fight to keep sex workers safe.</p>
<p>We've put together this resource section on Tryst, to help shine light on important organisations who are on the front line in the fight for sex workers rights. We hope this will lead to further solidarity between sex workers and the public.</p>
<ul>
  <li><a href="#sex-worker-advocacy-groups"><strong>Sex Worker Advocacy Groups</strong></a></li>
  <li><a href="#the-censorship-and-surveillance-of-sex-workers"><strong>The censorship and surveillance of Sex Workers</strong></a></li>
  <li><a href="#banking-discrimination-against-sex-workers"><strong>Banking discrimination against Sex Workers</strong></a></li>
  <li><a href="#sex-work-and-lgbtqi-rights"><strong>Sex work and LGBTQIA+ rights</strong></a></li>
  <li><a href="#sex-work-and-black-liberation"><strong>Sex work and Black Liberation</strong></a></li>
  <li><a href="#sex-work-and-disability-rights"><strong>Sex work and Disability Rights</strong></a></li>
  <li><a href="#sex-work-and-migration"><strong>Sex work and Migration</strong></a></li>
  <li><a href="#sex-work-and-parenthood"><strong>Sex Work and Parenthood</strong></a></li>
  <li><a href="#sex-work-and-feminism"><strong>Sex Work and Feminism</strong></a></li>
  <li><a href="#sex-work-and-labour-trafficking-in-the-sex-industry"><strong>Sex Work and Labour trafficking in the sex industry</strong></a></li>
  <li><a href="#sex-work-and-labour-rights"><strong>Sex Work and Labour rights</strong></a></li>
  <li><a href="#books-on-sex-work"><strong>Books on Sex Work</strong></a></li>
  <li><a href="#websites-and-digital-magazines-on-sex-work"><strong>Websites and digital magazines on Sex Work</strong></a></li>
  <li><a href="#podcasts-on-sex-work"><strong>Podcasts on Sex Work</strong></a></li>
  <li><a href="#how-to-help-sex-workers"><strong>How to help sex workers</strong></a></li>
  <li><a href="#sex-positive-csa-and-anti-trafficking-organisations"><strong>Sex positive CSA and anti trafficking Organisations</strong></a></li>
  <li><a href="#books-on-human-trafficking"><strong>Books on Human Trafficking</strong></a></li>
  <li><a href="#podcasts-on-human-trafficking"><strong>Podcasts on Human Trafficking</strong></a></li>
  <li><a href="#sex-worker-calendar-days"><strong>Sex Worker Calendar Days</strong></a></li>
  <li><a href="#resources-for-sex-workers"><strong>Resources for sex workers</strong></a></li>
  <li><a href="#resources-for-clients"><strong>Resources for clients</strong></a></li>
  <li><a href="/blog/tag/client-resources/"><strong>Client Guide</strong></a></li>
</ul>

<h2 id="sex-worker-advocacy-groups">Sex Worker Advocacy Groups</h2>
<p>The below are organisations dedicated to fighting for the rights of sex workers. We encourage you to share content from these organisations, donate and support them with whatever resources you can.</p>
<p>If we have missed any sex worker advocacy groups that you think belong on this list, please <a href="https://app.tryst.link/support/new" target="_blank" rel="noreferrer">get in touch with us and let us know</a>.</p>

<h2 id="globally">Globally</h2>
<ul>
  <li><a href="https://twitter.com/globalsexwork" target="_blank" rel="noreferrer"><strong>NSWP</strong></a> - The Global Network of Sex Work Projects amplifies the voices of sex workers globally, promoting health and human rights.</li>
  <li><a href="https://www.redumbrellafund.org/" target="_blank" rel="noreferrer"><strong>Red Umbrella Fund</strong></a> - The Red Umbrella Fund is the first global fund guided by and for sex workers.</li>
</ul>

<h2 id="united-states">United States</h2>
<ul>
  <li><a href="https://twitter.com/swopusa" target="_blank" rel="noreferrer"><strong>SWOP USA</strong></a> - National social justice network dedicated to fundamental human rights of sex workers focused on ending violence &amp; stigma</li>
  <li><a href="https://apagunion.com/join-apag/" target="_blank" rel="noreferrer"><strong>APAG (Adult Performance Artists Guild)</strong></a> - The goal of the APAG is to earn employee rights, set performer responsibilities, negotiate fair practices and fair wages, and help performers provide themselves with a better future.</li>
  <li><a href="http://swopbaltimore.weebly.com/" target="_blank" rel="noreferrer"><strong>SWOP Baltimore</strong></a> - Sex Worker Outreach Project's Baltimore chapter. Providing support, resources, &amp; community to sex workers.</li>
  <li><a href="https://twitter.com/swopbehindbars" target="_blank" rel="noreferrer"><strong>SWOP Behind Bars</strong></a> - SWOP Behind Bars provides incarcerated sex workers with resources to create community links from the inside out!</li>
  <li><a href="https://twitter.com/SWOPTampa" target="_blank" rel="noreferrer"><strong>SWOP Tampa Bay</strong></a> - Harm Reduction, Education, Advocacy, Solidarity and Community For SW &amp; Allies by SW &amp; Allies</li>
  <li><a href="https://twitter.com/SWOPHawaii" target="_blank" rel="noreferrer"><strong>SWOP Hawaii</strong></a> - Sex Workers Outreach Project for Hawaii. We are a peer to peer organisation led by current and former sex workers for sex workers in Hawaii</li>
  <li><a href="https://twitter.com/PghSWOP" target="_blank" rel="noreferrer"><strong>SWOP Pittsburgh</strong></a> - SWOP is a social justice network focusing on ending the violence and stigma associated with sex work through education and advocacy.</li>
  <li><a href="https://twitter.com/SWOPKentucky" target="_blank" rel="noreferrer"><strong>SWOP Kentucky</strong></a> - Sex Workers Outreach Project for Kentucky</li>
  <li><a href="https://twitter.com/SWOPBROOKLYN" target="_blank" rel="noreferrer"><strong>SWOP Brooklyn</strong></a> - SWOP chapter providing outreach, community education &amp; peer support!</li>
  <li><a href="https://twitter.com/PocSwop" target="_blank" rel="noreferrer"><strong>POC SWOP</strong></a> - Black-lead, Seattle-based chapter of the Sex Workers Outreach Project dedicated to POC voices and harm reduction in the sex trade.</li>
  <li><a href="https://twitter.com/StLouisSWOP" target="_blank" rel="noreferrer"><strong>SWOP St Louis</strong></a> - St. Louis Chapter of SWOPUSA</li>
  <li><a href="https://twitter.com/swopatx" target="_blank" rel="noreferrer"><strong>SWOP Austin Texas</strong></a> - Austin Texas autonomous chapter of the Sex Workers Outreach Project</li>
  <li><a href="https://twitter.com/MassSWAN" target="_blank" rel="noreferrer"><strong>Mass SWAN Boston</strong></a> - The Massachusetts Sex Worker Ally Network is a Boston-based activist group advocating for safety, dignity, and self-determination for all sex workers</li>
  <li><a href="https://www.swopmpls.com/about-1" target="_blank" rel="noreferrer"><strong>SWOP Minneapolis</strong></a> - The Minneapolis chapter of SWOP</li>
  <li><a href="https://twitter.com/Coyoteri" target="_blank" rel="noreferrer"><strong>COYOTE RI</strong></a> - Coyote RI (Call Off Your Old Tired Ethics) provides counselling and legal referrals for sex workers, and assistance in leaving sex work for different careers.</li>
  <li><a href="https://twitter.com/SwopSacramento" target="_blank" rel="noreferrer"><strong>SWOP Sacramento</strong></a> - Sex Workers Outreach Project Sacramento is social justice network dedicated to upholding the civil, labor and human rights of sexworkers and their communities</li>
  <li><a href="https://twitter.com/SWOPOrlando" target="_blank" rel="noreferrer"><strong>SWOP Orlando</strong></a> - SWOP ORLANDO seeks to protect the health and safety of folk in the sex trade</li>
  <li><a href="https://twitter.com/SWOPDetroit" target="_blank" rel="noreferrer"><strong>SWOP Detroit</strong></a> - Peer lead support &amp; camaraderie focus in the Detroit area.</li>
  <li><a href="https://twitter.com/SwopLosAngeles" target="_blank" rel="noreferrer"><strong>SWOP Los Angeles</strong></a> - Los Angeles chapter of the Sex Workers' Outreach Project SWOP USA | Dedicated to empowering those in the sex trade and ending stigma and violence</li>
  <li><a href="https://sacramentoswop.com/" target="_blank" rel="noreferrer"><strong>SWOP Sacremento</strong></a> - The Sex Workers Outreach Project- Sacramento is a California State social justice network dedicated to reducing harm, improving healthcare, and upholding both civil and human rights of sex workers and their communities.</li>
  <li><a href="https://twitter.com/SWOP_MI" target="_blank" rel="noreferrer"><strong>SWOP Michigan</strong></a> - SWOP MI focuses on safety, dignity, &amp; diversity of Sex Workers. Peer lead support &amp; camaraderie</li>
  <li><a href="https://www.swopchi.org/" target="_blank" rel="noreferrer"><strong>SWOP Chicago</strong></a> - Sex Workers Outreach Project Chicago is a grassroots organisation dedicated to improving the lives of current and former sex workers in the Chicago area, on and off of the job.</li>
  <li><a href="https://pocswop.swopusa.org/" target="_blank" rel="noreferrer"><strong>POC SWOP</strong></a> - POC SWOP's main focus at the moment is direct outreach to street-based sex workers via Green Light Project.</li>
  <li><a href="https://www.blacksexworkercollective.org/" target="_blank" rel="noreferrer"><strong>The Black Sex Workers Collective</strong></a> - Black Sex Workers Uniting to provide financial &amp; emotional support &amp; training for under-served groups of sex workers &amp; the LGBTQI community</li>
  <li><a href="https://swp.urbanjustice.org/" target="_blank" rel="noreferrer"><strong>Urban Justice Centre</strong></a> - UJC's Sex workers project engages in legal services, advocacy, education, media, and organizing to build a movement to protect the human rights of sex workers.</li>
  <li><a href="https://www.mightycause.com/organization/Point-Defiance-Aids-Project" target="_blank" rel="noreferrer"><strong>Project Safe</strong></a> - Project SAFE is a grassroots, direct-service and peer-based advocacy organization of: women, non-binary, gender non-conforming, and trans people in Philadelphia's sex trade.</li>
  <li><a href="https://twitter.com/safephila" target="_blank" rel="noreferrer"><strong>SAFE Philadelphia</strong></a> - SAFE believes in every woman and gnc persons' right to health and well-being as well as in their competency to protect and help herself and their community.</li>
  <li><a href="https://twitter.com/BAWSupport" target="_blank" rel="noreferrer"><strong>Bay Area Workers Support</strong></a> - Advocating for the health, safety &amp; livelihoods of Bay SWers through direct support &amp; community organizing.</li>
  <li><a href="https://twitter.com/DecrimNowDC" target="_blank" rel="noreferrer"><strong>Decrim Now DC</strong></a> - A collective of Black + brown sex workers, organizers + allies building safety for people in the sex trades in DC</li>
  <li><a href="https://twitter.com/DesireeAlliance" target="_blank" rel="noreferrer"><strong>Desiree Alliance</strong></a> - Social justice org of current &amp; former sex workers in coalition w/ national &amp; global allies working for human, labor &amp; civil rights for all sex workers</li>
  <li><a href="https://www.redcanarysong.net/" target="_blank" rel="noreferrer"><strong>Red Canary Song</strong></a> - Grassroots collective of Asian sex workers — for migrant justice. Labor rights not police raids.</li>
  <li><a href="https://twitter.com/UJCSexWorkers" target="_blank" rel="noreferrer"><strong>Sex Workers Project</strong></a> - SWP provides direct legal &amp; social services to sex workers &amp; survivors of human trafficking, advocating for safety &amp; rights.</li>
  <li><a href="https://twitter.com/SWWACwpg" target="_blank" rel="noreferrer"><strong>SWWAC</strong></a> - A coalition of Winnipeg-based sex workers, activists, researchers and health professionals promoting the human and labour rights of sex workers.</li>
  <li><a href="https://swaidvegas.org/" target="_blank" rel="noreferrer"><strong>SWAID Las Vegas</strong></a> - SW Mutual Aid Vegas is a fund created by sex workers for use by sex workers. Their goal is to quickly, efficiently and privately give out financial aid, contraceptives, harm reduction supplies and other materials to our community without significant wait times or other barriers that harm the most marginalised members of the sex working community.</li>
  <li><a href="https://www.mollyhouseproject.org/" target="_blank" rel="noreferrer"><strong>Molly House Project</strong></a> is a community of bois, men, and trans folk changing the way we talk masc* people in the sex trade.</li>
  <li><a href="https://wistlewomen.org/" target="_blank" rel="noreferrer"><strong>Wistle Women</strong></a> - Wistle Women are a non profit organisation offering free, 1:1 online english lessons to migrant sex workers.</li>
</ul>

<h2 id="canada">Canada</h2>
<ul>
  <li><a href="https://twitter.com/MaggiesToronto" target="_blank" rel="noreferrer"><strong>Maggie's Toronto SWAP</strong></a> - Maggies Toronto is one of Canada's oldest by &amp; for sex workers rights orgs advocating for our right to live &amp; work with safety + dignity since 1986!</li>
  <li><a href="https://twitter.com/POWER_Ottawa" target="_blank" rel="noreferrer"><strong>Power Ottawa</strong></a> - Prostitutes of Ottawa-Gatineau Work, Educate &amp; Resist is a volunteer-run organization working for sex worker human and labour rights.</li>
  <li><a href="https://www.swanvancouver.ca/" target="_blank" rel="noreferrer"><strong>SWAN Vancouver</strong></a> - Promoting the health, rights &amp; safety of im/migrant women engaged in sex work, through front-line service &amp; systemic advocacy.</li>
  <li><a href="https://www.safersexwork.ca/" target="_blank" rel="noreferrer"><strong>Peers Victoria</strong></a> - Peers was founded in 1995 by sex workers and community supporters. We support and empower sex workers and strive to engender pride and strength.</li>
  <li><a href="https://www.projet-lune.org/" target="_blank" rel="noreferrer"><strong>Projet L.U.N.E</strong></a> - Project L.U.N.E. is a group of membership, recognition and defense of social rights "by and for" sex workers.</li>
  <li><a href="https://sjwomenscentre.ca/programs/shop/" target="_blank" rel="noreferrer"><strong>SHOP</strong></a> - Safe Harbour Outreach Project exists to advocate for the human rights of sex workers in NL through front line services, supports and supplies.</li>
  <li><a href="https://twitter.com/PaceSociety" target="_blank" rel="noreferrer"><strong>PACE</strong></a> - Peer-driven organization providing harm reduction front-line support services by, with, &amp; for SexWork-ers since 1994.</li>
  <li><a href="https://twitter.com/shiftcalgary" target="_blank" rel="noreferrer"><strong>ShiftCalgary</strong></a> - Shift is a harm reduction and rights based support service for adults currently or formerly working in the sex industry.</li>
  <li><a href="https://swanwaterloo.ca/" target="_blank" rel="noreferrer"><strong>SWAN Waterloo</strong></a> - The Sex Workers Action Network of Waterloo Region (SWAN) is a group committed to recognizing and honouring individuals working in sex work in Waterloo Region.</li>
  <li><a href="https://chezstella.org/en/home/" target="_blank" rel="noreferrer"><strong>Stella Montreal</strong></a> - Stella, Maimie's friend, by and for sex workers. For decriminalization and to work in health, safety and with dignity</li>
</ul>

<h2 id="australia">Australia</h2>
<ul>
  <li><a href="https://twitter.com/scarletalliance" target="_blank" rel="noreferrer"><strong>Scarlet Alliance</strong></a> - Scarlet Alliance, Australian Sex Workers Association is the national peak org representing sex workers &amp; sex worker orgs. Formed in 1989.</li>
  <li><a href="https://twitter.com/vixenworkers" target="_blank" rel="noreferrer"><strong>Vixen Collective</strong></a> - Victoria's Peer Only Sex Worker Organisation</li>
  <li><a href="https://mobile.twitter.com/decolonisesw" target="_blank" rel="noreferrer"><strong>Decolonise Sex Work</strong></a> - Decolonise &amp; Destigmatize Indigenous Sex Work in Australia. Changing the way we view our Sex Working Mob.</li>
  <li><a href="https://twitter.com/MagentaWA" target="_blank" rel="noreferrer"><strong>Magenta WA</strong></a> - Magenta provide services to support and promote the health and safety of people involved in the sex industry in West Australia</li>
  <li><a href="https://twitter.com/SWEAR_WA" target="_blank" rel="noreferrer"><strong>Swear WA</strong></a> - Sex Work; Education, Advocacy &amp; Rights WA</li>
  <li><a href="https://twitter.com/TouchingBaseInc" target="_blank" rel="noreferrer"><strong>Touching Base</strong></a> - Touching Base developed out of the need to assist people with disability and sex workers to connect with each other.</li>
  <li><a href="https://twitter.com/the_debbys" target="_blank" rel="noreferrer"><strong>Debbie Doesn't Do It For Free</strong></a> - Sex-Worker Arts &amp; Performance Collective</li>
  <li><a href="https://twitter.com/Eros_Assoc" target="_blank" rel="noreferrer"><strong>Eros Association</strong></a> - The Eros Association is Australia's industry association for 'adults-only' retail, wholesale, media and entertainment.</li>
  <li><a href="https://twitter.com/SWOPmale" target="_blank" rel="noreferrer"><strong>SWOP Male</strong></a> - Male Project of Sex Workers Outreach Project Sexual health info &amp; support for male sex workers in NSW</li>
  <li><a href="https://twitter.com/sexindustrynetw" target="_blank" rel="noreferrer"><strong>SIN</strong></a> - SIN - is a peer based organisation run by sex workers for sex workers. Promoting the health, rights and well being of SA sex workers</li>
  <li><a href="https://twitter.com/SWOPnsw" target="_blank" rel="noreferrer"><strong>SWOP NSW</strong></a> - SWOP provides sexual health information &amp; support to people who engage in sex work in NSW.</li>
  <li><a href="https://twitter.com/SWOP_ACT" target="_blank" rel="noreferrer"><strong>SWOP ACT</strong></a> - SWOP is a peer-based community organisation whose primary purpose is the prevention of HIV and other STIs through education, referral and support.</li>
  <li><a href="https://x.com/respectqld" target="_blank" rel="noreferrer"><strong>Respect Inc QLD</strong></a> - Queensland Sex Worker Organisation by and for sex workers</li>
</ul>

<h2 id="new-zealand">New Zealand</h2>
<ul>
  <li><a href="https://www.nzpc.org.nz/" target="_blank" rel="noreferrer"><strong>New Zealand Prostitutes' Collective</strong></a> - NZPC is a grass roots not for profit organisation. We provide information and services for people who are doing sex work or thinking about doing sex work.</li>
</ul>

<h2 id="europe">Europe</h2>
<ul>
  <li><a href="https://twitter.com/hydra_berlin" target="_blank" rel="noreferrer"><strong>Hydra Berlin</strong></a> - Advice center &amp; meeting point for sex workers in Berlin</li>
  <li><a href="https://twitter.com/sexworkeurope" target="_blank" rel="noreferrer"><strong>ICRSE</strong></a> - ICRSE, International Committee on the Rights of SexWorkers in Europe.</li>
  <li><a href="https://twitter.com/STRASS_Syndicat" target="_blank" rel="noreferrer"><strong>STRASS</strong></a> - Sex workers' trade union in France.</li>
  <li><a href="https://twitter.com/SWAN_Network" target="_blank" rel="noreferrer"><strong>SWAN</strong></a> - The Sex Workers Rights Advocacy Network (SWAN) is a network of civil society organizations and sex worker groups in Central and Eastern Europe and Central Asia</li>
  <li><a href="https://twitter.com/PROUDnl" target="_blank" rel="noreferrer"><strong>PROUD Netherlands</strong></a> - Interest group for and by sex workers</li>
  <li><a href="https://twitter.com/SWAIIreland" target="_blank" rel="noreferrer"><strong>SWAI Ireland</strong></a> - SWAI promotes the human rights, equality &amp; participation of sex workers</li>
  <li><a href="https://twitter.com/fuckforbundet" target="_blank" rel="noreferrer"><strong>Fuckforbundet</strong></a> - Community for sex workers in Sweden, fighting for Rights Not Rescue</li>
  <li><a href="https://twitter.com/ScotPep" target="_blank" rel="noreferrer"><strong>SCOT Pep</strong></a> - Sex worker-led charity fighting to defend &amp; extend the human rights and labour rights of sex workers in Scotland.</li>
  <li><a href="https://twitter.com/RoseAlliance" target="_blank" rel="noreferrer"><strong>Rose Alliance</strong></a> - Fighting against stigma and for the rights to work, health and safety for sex workers in Sweden and worldwide.</li>
  <li><a href="https://swpkontakt.org/" target="_blank" rel="noreferrer"><strong>Sex Work Polska</strong></a> - Coalition for the rights of employees and sex workers in Poland</li>
</ul>

<h2 id="united-kingdom">United Kingdom</h2>
<ul>
  <li><a href="https://twitter.com/SexWorkHive" target="_blank" rel="noreferrer"><strong>SWARM</strong></a> - SWARM is a grassroots sex worker-led collective fighting criminalisation, supporting sex workers, &amp; engaging in solidarity across issues of justice</li>
  <li><a href="https://twitter.com/ProstitutesColl" target="_blank" rel="noreferrer"><strong>Prostitutes Collective</strong></a> - Since 1975 the English Collective of Prostitutes has been campaigning for decriminalisation and safety for sex workers</li>
  <li><a href="https://twitter.com/POWNotts" target="_blank" rel="noreferrer"><strong>POWNotts</strong></a> - Providing services and support to sex workers and those affected by sex work in Nottingham</li>
  <li><a href="http://www.scot-pep.org.uk/" target="_blank" rel="noreferrer"><strong>SCOT PEP</strong></a> - SCOT-PEP is a registered charity dedicated to the promotion of sex workers' rights, safety, and health.</li>
  <li><a href="https://linktr.ee/POWNOTTS" target="_blank" rel="noreferrer"><strong>POW Nottingham</strong></a> - Services and support to sex workers and those affected by sex work in Nottingham.</li>
</ul>

<h2 id="asia">Asia</h2>
<ul>
  <li><a href="https://www.apnsw.info/background" target="_blank" rel="noreferrer"><strong>APNSW</strong></a> - Asia Pacific Network of Sex Workers works with sex workers across Asia Pacific promoting health and human rights.</li>
  <li><a href="https://www.facebook.com/PhilippineSexWorkersCollective/" target="_blank" rel="noreferrer"><strong>Philippine Sex Worker Collective</strong></a> - An alliance of sex workers who are determined to fight against all odds for their human rights</li>
</ul>

<h2 id="central-and-south-america">Central and South America</h2>
<ul>
  <li><a href="http://www.redtrasex.org/" target="_blank" rel="noreferrer"><strong>RedTraSex LAC</strong></a> - Network of Sex Workers of Latin America and the Caribbean.</li>
  <li><a href="https://plaperts.nswp.org/" target="_blank" rel="noreferrer"><strong>PLAPERTS</strong></a> - Developing leadership and advocacy for the defense and promotion of our human rights as sex workers (TS), women, men and transgender people, including people living with HIV, migrants and drug users</li>
  <li><a href="https://twitter.com/fundacionmargen" target="_blank" rel="noreferrer"><strong>Fundación Margen</strong></a> - Fundación Margen enables training and self-care processes, building an organization for Chilean and migrant sex workers.</li>
  <li><a href="https://twitter.com/brigadaelisa" target="_blank" rel="noreferrer"><strong>Brigada Callejera de Apoyo a la Mujer Elisa Mtz AC</strong></a> - fighting against human trafficking for 30 years and defend labor rights of sex workers</li>
</ul>

<h3 id="the-censorship-and-surveillance-of-sex-workers">The Censorship and surveillance of Sex Workers</h3>
<ul>
  <li><a href="https://www.xbiz.com/p/censorship" target="_blank" rel="noreferrer">The Censorship of Sex Workers Online</a> - Gustavo Turner</li>
  <li><a href="https://dailycaller.com/2022/03/09/porn-star-cheri-deville-discusses-credit-card-censorship/" target="_blank" rel="noreferrer">'I Tried To Use A Carrot-Shaped Dildo': Porn Star Cherie DeVille Talks About Credit Card Censorship</a> - Brianna Lyman</li>
  <li><a href="https://www.them.us/story/anti-lgbtq-group-onlyfans-porn-ban" target="_blank" rel="noreferrer">Blame is Anti LGTQ group for Only Fans' Ban on Porn</a> - Molly Spraygren</li>
  <li><a href="https://unicornriot.ninja/2018/sex-work-after-sesta-fosta-a-discussion-with-maggie-mayhem-at-def-con/" target="_blank" rel="noreferrer">Sex work after FOSTA/SESTA: A discussion with Maggie Mayhem</a></li>
  <li><a href="https://www.xbiz.com/news/251170/why-is-liberal-paper-the-guardian-publishing-porn-is-human-trafficking-propaganda" target="_blank" rel="noreferrer">Why Is Liberal Paper The Guardian Publishing 'Porn Is Human Trafficking' Propaganda?</a> - Gustavo Turner</li>
  <li><a href="https://observer.com/2019/11/sex-workers-mass-surveillance-big-tech/" target="_blank" rel="noreferrer">Sex Workers Are at the Forefront of the Fight Against Mass Surveillance and Big Tech</a> - Erin Taylor</li>
  <li><a href="https://www.engadget.com/2019-05-31-sex-lies-and-surveillance-fosta-privacy.html" target="_blank" rel="noreferrer">Sex, lies, and surveillance: Something's wrong with the war on sex trafficking</a> - Violet Blue</li>
  <li><a href="https://www.thenation.com/article/society/only-fans-sex-work/" target="_blank" rel="noreferrer">When Sex Workers Speak, Who Listens?</a> - Emily Coombes</li>
  <li><a href="https://mrhands.substack.com/p/onlyfans-shows-that-adult-games-could" target="_blank" rel="noreferrer">OnlyFans shows that adult games could be next</a> - Mr Hands</li>
  <li><a href="https://www.theverge.com/2018/5/16/17360458/anti-sex-trafficking-law-fosta-sex-work-education-oschool" target="_blank" rel="noreferrer">Anti-Sex Trafficking Law FOSTA Is Hurting Online Sex Educators, Too</a> - Garrett Beard</li>
  <li><a href="https://hackinghustling.org/wp-content/uploads/2020/01/HackingHustling-Erased.pdf" target="_blank" rel="noreferrer">Erased: The Impact of FOSTA/SESTA</a> - Hacking and Hustling</li>
  <li><a href="https://www.vice.com/en/article/wxqy4z/petition-shut-down-pornhub-trafficking-hub-earn-it" target="_blank" rel="noreferrer">How a Petition to Shut Down Pornhub Got Two Million Signatures</a> - Samantha Cole</li>
  <li><a href="https://reason.com/2019/08/26/secret-memos-show-the-government-has-been-lying-about-backpage/" target="_blank" rel="noreferrer">Secret Memos Show the Government Has Been Lying About Backpage All Along</a> - Elizabeth Nolan Brown</li>
  <li><a href="https://www.youtube.com/watch?v=lp7SdRyLaLw" target="_blank" rel="noreferrer">Religion and Banks: How the New War on Porn Tries to Defund Sex Workers</a> - Holly Randall Unfiltered</li>
</ul>

<h3 id="banking-discrimination-against-sex-workers">Banking discrimination against Sex Workers</h3>
<ul>
  <li><a href="https://www.aclu.org/news/lgbtq-rights/paypal-and-venmo-are-shutting-out-sex-workers-putting-lives-and-livelihoods-at-risk/" target="_blank" rel="noreferrer">PayPal and Venmo are Shutting Out Sex Workers, Putting Lives and Livelihoods at Risk</a> - LaLa B Holston-Zannell</li>
  <li><a href="https://www.acceptancematters.org/" target="_blank" rel="noreferrer">Sex Work and Banking Discrimination #AcceptanceMatters</a></li>
  <li><a href="https://www.wired.com/2015/07/credit-card-firms-just-put-sex-workers-like-risk/" target="_blank" rel="noreferrer">Credit Card Firms Just Put Sex Workers Like Me at More Risk</a> - Sioxsie Q James</li>
  <li><a href="https://www.xbiz.com/news/256588/the-new-war-on-porn-how-moral-crusaders-mainstream-media-and-politicians-are-gunning-for-xxx" target="_blank" rel="noreferrer">The New War on Porn: How Moral Crusaders, Mainstream Media and Politicians Are Gunning for XXX</a> - Gustavo Turner</li>
  <li><a href="https://www.thedailybeast.com/the-banks-war-on-porn" target="_blank" rel="noreferrer">The Banks War on Porn</a> - Richard Abowitz and Marlow Stern</li>
  <li><a href="https://www.eff.org/deeplinks/2020/12/visa-and-mastercard-are-trying-dictate-what-you-can-watch-pornhub" target="_blank" rel="noreferrer">Visa and Mastercard are Trying to Dictate What You Can Watch on Pornhub</a> - EFF</li>
  <li><a href="https://montreal.ctvnews.ca/independent-creators-say-they-stand-to-lose-the-most-from-credit-card-crackdown-on-pornhub-1.5240517" target="_blank" rel="noreferrer">Independent creators say they stand to lose the most from credit card crackdown on Pornhub</a> - Adam Kovac</li>
  <li><a href="https://www.fightforthefuture.org/news/2021-10-08-hey-mastercard-if-acceptancematters-then-stop-putting-sex-workers-and-online-human-rights-in-danger/" target="_blank" rel="noreferrer">Hey MasterCard, if #AcceptanceMatters then stop putting sex workers and online human rights in danger.</a> - Fight for the Future</li>
</ul>

<h3 id="sex-work-and-lgbtqi-rights">Sex work and LGBTQI+ rights</h3>
<ul>
  <li><a href="https://time.com/5604224/stonewall-lgbt-sex-worker-history/" target="_blank" rel="noreferrer">Sex Workers Are an Important Part of the Stonewall Story, But Their Role Has Been Forgotten</a> - S. Stern</li>
  <li><a href="https://transgenderlawcenter.org/trans-agenda-freedom-thrive" target="_blank" rel="noreferrer">Freedom to Thrive</a> - Transgender Law Center</li>
  <li><a href="https://www.advocate.com/commentary/2015/07/15/op-ed-how-lgbt-liberation-connects-oldest-profession" target="_blank" rel="noreferrer">How LGBT Liberation Connects to the Oldest Profession</a> - Diane Anderson-Minshall</li>
  <li><a href="https://titsandsass.com/how-sex-work-got-us-this-far-in-gay-liberation/" target="_blank" rel="noreferrer">How Sex Work Got Us This Far In Gay Liberation</a> - Titts and Sass</li>
  <li><a href="https://junkee.com/queer-safety-online/324367" target="_blank" rel="noreferrer">Queer Online Spaces Are Being Threatened By The Government's Internet Regulation</a> - Junkee</li>
  <li><a href="https://www.them.us/story/only-fans-porn-ban-lgbtq" target="_blank" rel="noreferrer">OnlyFans' Ban on Sexually Explicit Content Will Hurt Queer and Trans Sex Workers Most</a> - Samantha Riedel</li>
  <li><a href="https://www.nbcnews.com/think/opinion/ebay-onlyfans-trump-s-anti-sex-internet-crusade-silencing-lgbtq-ncna1278927" target="_blank" rel="noreferrer">From eBay to OnlyFans, Trump's anti-sex internet crusade is silencing LGBTQ culture</a> - Mary Emily O'Hara</li>
  <li><a href="https://transequality.org/sites/default/files/Meaningful%20Work-Full%20Report_FINAL_3.pdf" target="_blank" rel="noreferrer">Meaningful Work: Transgender Experiences in the Sex Trade</a></li>
  <li><a href="https://slate.com/human-interest/2018/02/decriminalizing-prostitution-is-central-to-transgender-rights.html" target="_blank" rel="noreferrer">Decriminalizing Prostitution Is Central to Transgender Rights</a> - Evan Urquhart</li>
  <li><a href="https://survivorsagainstsesta.org/lgbtq/" target="_blank" rel="noreferrer">Sex Work is an LGBTQIA+ Issue</a> - Survivors Against SESTA</li>
  <li><a href="https://www.bloomberg.com/news/articles/2015-02-25/a-groundbreaking-new-study-reveals-how-lgbtq-teens-engage-in-survival-sex" target="_blank" rel="noreferrer">When Sex Means Survival for LGBTQ Teens</a> - Shauna Miller</li>
  <li><a href="https://www.thetaskforce.org/national-lgbtq-task-force-calls-for-decriminalization-of-sex-work/" target="_blank" rel="noreferrer">National LGBT Taskforce Calls for the Decriminalisation of Sex Work</a></li>
  <li><a href="https://www.them.us/story/fosta-sesta-silencing-queer-comics" target="_blank" rel="noreferrer">How Queer Adult Comic Artists Are Being Silenced By FOSTA-SESTA</a> - Matt Baume</li>
  <li><a href="https://archermagazine.com.au/2018/01/tilly-lawless-making-space/" target="_blank" rel="noreferrer">Tilly Lawless: Making space as a sex worker</a></li>
</ul>

<h3 id="sex-work-and-black-liberation">Sex work and Black Liberation</h3>
<ul>
  <li><a href="https://truthout.org/articles/black-sex-workers-lives-matter-appropriation-of-black-suffering" target="_blank" rel="noreferrer">Black Sex Workers' Lives Matter: Appropriation of Black Suffering</a> - Robyn Maynard</li>
  <li><a href="https://ccrjustice.org/home/get-involved/tools-resources/podcasts/episode-36-decriminalize-sex-work-freedom-dreams-black" target="_blank" rel="noreferrer">Decriminalize Sex Work - Freedom Dreams of Black Trans Liberation</a> - Center for Constitutional Rights</li>
  <li><a href="https://www.blackwomenradicals.com/blog-feed/full-decriminalization-is-full-freedom-tamika-spellman-on-belonging-and-towards-black-sex-worker-liberation" target="_blank" rel="noreferrer">Full Decriminalisation is full freedom: Tamika Spellman on Belonging and towards Black Sex Worker liberation</a> - Jaimee A. Swift</li>
  <li><a href="https://everydayfeminism.com/2017/12/black-sex-workers-lives-matter/" target="_blank" rel="noreferrer">You Can't Say Black Lives Matter and Exclude Black Sex Workers</a> - suprihmbe</li>
  <li><a href="https://xtramagazine.com/power/decriminalize-sex-work-206843" target="_blank" rel="noreferrer">A revolution led by sex workers</a> - Chanelle Gallant</li>
  <li><a href="https://www.poz.com/blog/black-sex-workers-history-black-history" target="_blank" rel="noreferrer">Black Sex Workers' History Is Black History</a> - AIDS United</li>
  <li><a href="https://www.antitraffickingreview.org/index.php/atrjournal/article/view/261/245" target="_blank" rel="noreferrer">Black Suffering for/from Anti-trafficking Advocacy</a> - Lyndsey P. Beutin</li>
  <li><a href="https://www.history.com/news/white-slave-mann-act-jack-johnson-pardon" target="_blank" rel="noreferrer">The 'White Slavery' Law That Brought Down Jack Johnson is Still in Effect</a> - Erin Blakemore</li>
  <li><a href="http://hrlr.law.columbia.edu/hrlr/the-roots-of-modern-day-slavery-the-page-act-and-the-mann-act/" target="_blank" rel="noreferrer">The Roots of "Modern Day Slavery": The Page Act and the Mann Act</a> - Lorelei Lee</li>
  <li><a href="https://www.wearyourvoicemag.com/black-brown-sex-workers/" target="_blank" rel="noreferrer">Black and Brown Sex Workers Keep getting pushed to the margins</a> - Suprihmbé</li>
</ul>

<h3 id="sex-work-and-disability-rights">Sex work and Disability Rights</h3>
<ul>
  <li><a href="https://rootedinrights.org/sex-work-is-a-disability-issue-so-why-doesnt-the-disability-community-recognize-that/" target="_blank" rel="noreferrer">Sex Work is a disability rights issue, so why doesn't the disability community recognise that?</a> - Katie Tastrom</li>
  <li><a href="https://www.huffpost.com/entry/disabled-sex-worker-destigmatize-sex-work_n_5b16d7a5e4b0734a99382480" target="_blank" rel="noreferrer">I'm A Disabled Sex Worker, And This Is What I Want You To Know</a> - Hayley Jade</li>
  <li><a href="https://www.okwhatever.org/topics/naughty/disabled-sex" target="_blank" rel="noreferrer">What's Sex Got To Do With Disability Rights?</a> - Jacqueline Gualtieri</li>
  <li><a href="https://www.disabledwomenireland.org/disabilityisntadirtyword/2021/3/8/kiko-demon-many-disabilities-are-invisble-and-for-those-of-us-with-invisible-disabilities-who-are-also-sex-workers-our-lives-and-the-challenges-we-face-are-doubly-invisible" target="_blank" rel="noreferrer">Nothing about us without us: Disabled Sex Workers in Ireland</a> - Disabled Women Ireland</li>
  <li><a href="https://rewirenewsgroup.com/article/2018/07/12/disabled-sex-workers-congress-anti-trafficking-legislation-life-threatening/" target="_blank" rel="noreferrer">For Disabled Sex Workers, Congress' Anti-Trafficking Legislation Is Life Threatening</a> - Cyrée Jarelle Johnson</li>
  <li><a href="https://www.iol.co.za/weekend-argus/lifestyle/sex-work-and-disability-co-exist-0f7aa4cf-f026-4bf4-998c-a0ece6af44c7" target="_blank" rel="noreferrer">Sex work and disability co-exist</a> - Keshia Africa</li>
  <li><a href="https://www.mamamia.com.au/sex-worker-disability/" target="_blank" rel="noreferrer">We need to talk about sex work... and disability</a> - Rachel Wotton</li>
  <li><a href="https://www.vice.com/en/article/qjbxav/for-people-with-disabilities-sex-work-is-still-grounded-in-stigma" target="_blank" rel="noreferrer">For People with Disabilities, Sex Work is Still Grounded in Stigma</a> - Julie Fenwick</li>
  <li><a href="https://www.psychologytoday.com/us/blog/women-who-stray/202203/sex-workers-and-persons-disabilities" target="_blank" rel="noreferrer">Sex Workers and Persons With Disabilities</a> - Dr David J. Ley</li>
</ul>

<h3 id="sex-work-and-migration">Sex work and Migration</h3>
<ul>
  <li><a href="https://static1.squarespace.com/static/5e4835857fcd934d19bd9673/t/5e8902eb7de63058bf1fa6c6/1586037486472/Understanding+Migrant+Sex+workers.pdf" target="_blank" rel="noreferrer">Understanding Migrant Sex Workers</a> - Butterfly</li>
  <li><a href="https://www.thenation.com/article/activism/red-canary-song-wu-interview/" target="_blank" rel="noreferrer">Migrant Massage Workers Don't Need to Be Rescued</a> - Rosemarie Ho</li>
  <li><a href="https://www.youtube.com/watch?v=n67lgR2R58k" target="_blank" rel="noreferrer">Alice Snedden's Bad News - Migrant Sex Workers</a></li>
  <li><a href="https://static1.squarespace.com/static/5e4835857fcd934d19bd9673/t/6052be06b706164bacfc7387/1616035334746/10_Myths_About_Human_Trafficking_in_the_Chinese_Migrant_Community.pdf" target="_blank" rel="noreferrer">10 Myths About Human Trafficking in the Chinese Migrant Community</a> - Red Canary Song</li>
  <li><a href="https://www.redcanarysong.net/s/Behind-the-rescue.pdf" target="_blank" rel="noreferrer">Behind the Rescue: How Anti-Trafficking Investigations and Policy Harm Migrant Sex Workers</a> - Butterfly Network</li>
  <li><a href="https://www.lauraagustin.com/" target="_blank" rel="noreferrer">Dr Laura Agustín on Migration, Sex Work, Trafficking and the Rescue Industry</a></li>
  <li><a href="https://www.opendemocracy.net/en/beyond-trafficking-and-slavery/rights-not-rescue-migrant-sex-workers/" target="_blank" rel="noreferrer">Rights not rescue for migrant sex workers</a> - Luca Stevenson</li>
  <li><a href="https://www.theage.com.au/national/victoria/most-migrant-sex-workers-satisfied-with-their-work-australian-institute-of-criminology-20160722-gqb5ww.html" target="_blank" rel="noreferrer">Most migrant sex workers satisfied with their work</a> - Julie Medew</li>
</ul>

<h3 id="sex-work-and-parenthood">Sex Work and Parenthood</h3>
<ul>
  <li><a href="https://inews.co.uk/opinion/comment/universal-credit-sex-work-single-mothers-inquiry-271268" target="_blank" rel="noreferrer">We are Single Mothers and Sex Workers</a> - Niki Adams</li>
  <li><a href="https://www.elephantjournal.com/2016/03/im-a-sex-worker-and-this-is-what-ill-tell-my-child/" target="_blank" rel="noreferrer">I'm a Sex Worker, and This is What I'll tell my Child</a> - Elle Stanger</li>
  <li><a href="https://inthesetimes.com/article/presumed-guilty-of-bad-mothering" target="_blank" rel="noreferrer">The Right To Mother and Do Sex Work</a> - Carrie Weisman</li>
  <li><a href="https://www.businessinsider.com.au/working-in-sex-industry-prepared-be-wife-mother-2019-11" target="_blank" rel="noreferrer">Here's how working in the sex industry prepared me to be a wife and mother</a> - Melissa Petro</li>
  <li><a href="https://abeautifulperspective.com/2018/01/perspective/" target="_blank" rel="noreferrer">It's time to stop stigmatizing sex worker mothers</a> - Juniper Fitzgerald</li>
  <li><a href="/blog/but-what-about-the-children-jessie-sage-on-motherhood-and-sex-work/">But what about the children? Jessie Sage on motherhood and sex work</a> - Jessie Sage</li>
  <li><a href="https://www.refinery29.com/en-gb/2016/11/130296/single-mum-sex-workers-decriminalise-prostitution-campaign" target="_blank" rel="noreferrer">What You Don't Know About Sex Workers</a> - Natalie Gil</li>
  <li><a href="https://inews.co.uk/opinion/comment/like-mother-sex-worker-91153" target="_blank" rel="noreferrer">What it's like to be a mother and a sex worker</a> - Stella Winter</li>
  <li><a href="https://www.vice.com/en/article/bj388w/what-its-like-being-a-mom-and-a-sex-worker" target="_blank" rel="noreferrer">What It's Like Being a Mom and a Sex Worker</a> - Juniper Fitzgerald</li>
</ul>

<h3 id="sex-work-and-feminism">Sex Work and Feminism</h3>
<ul>
  <li><a href="https://iai.tv/articles/is-feminism-failing-sex-workers-auid-835" target="_blank" rel="noreferrer">Is Feminism Failing Sex Workers</a> - Niki Adams</li>
  <li><a href="https://www.opendemocracy.net/en/beyond-trafficking-and-slavery/the-false-feminism-of-criminalising-sex-workers-clients/" target="_blank" rel="noreferrer">The false feminism of criminalising sex workers' clients</a> - Frankie Miren and Laura Watson</li>
  <li><a href="https://www.elle.com/life-love/a35459542/lorelei-lee-we-too-sex-work-essays-excerpt/" target="_blank" rel="noreferrer">When She Says Woman, She Doesn't Mean Me</a> - Lorelei Lee</li>
  <li><a href="https://newrepublic.com/article/155481/liberal-feminism-sex-work-problem" target="_blank" rel="noreferrer">Liberal Feminism Has a Sex Work Problem</a> - Melissa Gira Grant</li>
  <li><a href="https://www.youtube.com/watch?v=n5Qu6i2EAUY" target="_blank" rel="noreferrer">Sex Work isn't Empowering</a> - Elexus Jionde</li>
  <li><a href="https://www.mic.com/articles/142879/4-feminist-reasons-why-we-need-to-support-sex-workers" target="_blank" rel="noreferrer">4 Feminist Reasons Why We Need to Support Sex Workers</a> - Leigh Cuen</li>
  <li><a href="https://theconversation.com/radical-feminists-objection-to-sex-work-is-profoundly-un-feminist-81333" target="_blank" rel="noreferrer">Radical feminists' objection to sex work is profoundly un-feminist</a> - Lauren Rosewarne</li>
  <li><a href="https://www.iwraw-ap.org/wp-content/uploads/2020/04/FACT-Manifesto-web.pdf" target="_blank" rel="noreferrer">Feminist approaches to Anti Trafficking: A manifesto</a></li>
  <li><a href="https://www.pivotlegal.org/why_feminism_must_include_the_fight_for_sex_workers_rights" target="_blank" rel="noreferrer">Why feminism must include the fight for sex workers' rights</a> - Kerry Porth</li>
  <li><a href="https://www.dazeddigital.com/life-culture/article/43616/1/sex-workers-now-have-a-feminist-movement-on-their-side-international-womens-day" target="_blank" rel="noreferrer">Sex workers now have a feminist movement on their side</a> - Stacy Clare</li>
  <li><a href="https://www.redumbrellafund.org/feminism-supports-sex-workers-rights/" target="_blank" rel="noreferrer">My Feminism Supports Sex Workers' Rights</a> - Rachel Drucker</li>
  <li><a href="https://www.independent.co.uk/voices/sex-work-ireland-kildare-brothel-new-york-trades-act-a8954151.html" target="_blank" rel="noreferrer">Feminists, if you support the 'Nordic' approach to sex work, you're co-signing the imprisonment of women</a> - Molly Smith</li>
</ul>

<h3 id="sex-work-and-labour-trafficking-in-the-sex-industry">Sex Work and Labour Trafficking in the sex industry</h3>
<ul>
  <li><a href="https://www.youtube.com/watch?v=eauTag4tX5g" target="_blank" rel="noreferrer">What Governments Don't Want You To Know About Modern Slavery</a> - Vice World News</li>
  <li><a href="https://www.facebook.com/freedomunitedHQ/videos/409211247423823/" target="_blank" rel="noreferrer">Why decriminalizing sex work will help to end trafficking</a> - Freedom United</li>
  <li><a href="https://www.redpepper.org.uk/criminalising-sex-work-wont-help-trafficked-women/" target="_blank" rel="noreferrer">Criminalising sex work won't help victims of trafficking</a> - Stella Winter and Liliana Gashi</li>
  <li><a href="https://www.vice.com/en/article/n7bj9w/anti-porn-extremism-pornhub-traffickinghub-exodus-cry-ncose" target="_blank" rel="noreferrer">The Crusade Against Pornhub Is Going to Get Someone Killed</a> - Samantha Cole</li>
  <li><a href="https://www.thedailybeast.com/inside-exodus-cry-the-shady-evangelical-group-with-trump-ties-waging-war-on-pornhub" target="_blank" rel="noreferrer">Inside Exodus Cry: The Shady Evangelical Group With Trump Ties Waging War on Pornhub</a> - Tarpley Hitt</li>
  <li><a href="https://reason.com/2019/02/22/hate-crimes-and-human-trafficking/" target="_blank" rel="noreferrer">Stop letting people lie to you about hate crime and human trafficking spikes</a> - Elizabeth Nolan Brown</li>
  <li><a href="https://www.huffingtonpost.com.au/entry/futile-quest-hard-numbers-child-sex-trafficking_n_5f6921cac5b655acbc6e9e70" target="_blank" rel="noreferrer">The Futile Quest for Hard Numbers on Child Sex Trafficking</a> - Michael Hobbs</li>
  <li><a href="https://www.opendemocracy.net/en/beyond-trafficking-and-slavery/dont-call-it-sex-trafficking/" target="_blank" rel="noreferrer">Don't call it 'sex trafficking'</a> - Ben Chapman-Schmidt</li>
  <li><a href="https://avn.com/business/articles/legal/op-ed-british-journal-of-criminology-study-on-violence-in-porn-900127.html" target="_blank" rel="noreferrer">Op-Ed: British Journal of Criminology Study on 'Violence' in Porn</a> - Cathy Reisenwitz</li>
  <li><a href="https://www.washingtonpost.com/news/the-watch/wp/2014/03/27/lies-damned-lies-and-sex-work-statistics/" target="_blank" rel="noreferrer">Lies, damned lies and sex work statistics</a> - Maggie McNeil</li>
  <li><a href="https://psmag.com/news/law-enforcements-backpage-problem" target="_blank" rel="noreferrer">Law Enforcement's Backpage Problem</a> - Morgan Baskin</li>
  <li><a href="https://www.dailydot.com/irl/increase-sex-trafficking-sesta-fosta/" target="_blank" rel="noreferrer">Sex workers called it: 'Anti-sex-trafficking' law causes more sex trafficking</a> - Alex Dalbey</li>
  <li><a href="https://www.rosekalemba.com/blog/dg05qroc6c9s3m7f1g2m7duv5kaojp" target="_blank" rel="noreferrer">How I Survived The Anti-Trafficking Movement</a> - Rose Kalemba</li>
  <li><a href="https://www.opendemocracy.net/en/beyond-trafficking-and-slavery/criminalising-sex-workers-clients-will-make-trafficking-worse-in-the-uk/" target="_blank" rel="noreferrer">Criminalising sex workers' clients makes trafficking worse</a> - Andrew Wallis</li>
  <li><a href="https://www.vice.com/en/article/bvxev5/inside-a-massive-anti-trafficking-charitys-blundering-overseas-missions" target="_blank" rel="noreferrer">Inside a Massive Anti-Trafficking Charity's Blundering Overseas Missions</a> - Anna Merlan and Tim Marchman</li>
  <li><a href="https://www.opendemocracy.net/en/beyond-trafficking-and-slavery/private-donors-the-pied-pipers-of-modern-slavery/" target="_blank" rel="noreferrer">Private donors: the pied pipers of 'modern slavery'?</a> - Mike Dottridge</li>
  <li><a href="https://www.vice.com/en/article/k7a3qw/a-famed-anti-sex-trafficking-group-has-a-problem-with-the-truth" target="_blank" rel="noreferrer">A Famed Anti-Sex Trafficking Group Has a Problem With the Truth</a> - Anna Merlan and Tim Marchman</li>
  <li><a href="https://www.dressember.org/blog/breaking-down-the-myth-why-familial-human-trafficking-goes-unnoticed" target="_blank" rel="noreferrer">Breaking Down the Myth: Why Familial Human Trafficking Goes Unnoticed</a> - Victoria Shircliffe</li>
  <li><a href="https://www.opendemocracy.net/en/beyond-trafficking-and-slavery/the-truth-about-modern-slavery-offenders/" target="_blank" rel="noreferrer">The truth about modern slavery offenders</a> - David Gadd and Rose Broad</li>
  <li><a href="https://titsandsass.com/casualties-of-war-the-wars-on-drugs-and-trafficking/" target="_blank" rel="noreferrer">Casualties of War: The Wars on Drugs and Trafficking</a> - Justice Rivera</li>
</ul>

<h3 id="sex-work-and-labour-rights">Sex Work and Labour rights</h3>
<ul>
  <li><a href="https://www.them.us/story/sex-workers-speak-out-about-coronavirus" target="_blank" rel="noreferrer">"Prostitution is the Social Safety Net in This Country": Sex Workers Speak Out About Coronavirus</a> - Matt Baume</li>
  <li><a href="https://www.hrw.org/news/2019/08/07/why-sex-work-should-be-decriminalized" target="_blank" rel="noreferrer">Why Sex Work Should Be Decriminalised</a> - Human Rights Watch</li>
  <li><a href="https://freedomnetworkusa.org/app/uploads/2021/09/FNUSAStatementDecrimSept2021.pdf" target="_blank" rel="noreferrer">Preventing Sex Trafficking Requires the Full Decriminalization of Sex Work</a> - Freedom Network USA</li>
  <li><a href="https://www.amnesty.org/en/latest/news/2016/05/amnesty-international-publishes-policy-and-research-on-protection-of-sex-workers-rights/" target="_blank" rel="noreferrer">Amnesty International publishes policy and research on protection of sex workers' rights</a></li>
  <li><a href="https://www.aclu.org/sites/default/files/field_document/aclu_sex_work_decrim_research_brief.pdf" target="_blank" rel="noreferrer">Is Sex Work Decriminalization The Answer? What The Research Tells Us</a> - ACLU</li>
  <li><a href="https://www.bloomberg.com/opinion/articles/2019-12-03/decriminalizing-sex-work-reduces-violence-against-women" target="_blank" rel="noreferrer">The Economic Case for Decriminalizing Sex Work</a> - Karl W. Smith</li>
  <li><a href="https://www.opensocietyfoundations.org/voices/problem-criminalizing-sex-workers-clients" target="_blank" rel="noreferrer">The Problem with Criminalizing Sex Workers' Clients</a> - Kate McGrew and Sebastian Kohn</li>
  <li><a href="https://medium.com/@dominaelle/how-an-oil-heiress-attacked-sex-workers-and-their-clients-or-how-to-weaponize-privilege-to-wage-65e59a41dd5b" target="_blank" rel="noreferrer">How an oil heiress attacked sex workers and their clients</a> - Domina Elle</li>
  <li><a href="https://www.opendemocracy.net/en/beyond-trafficking-and-slavery/there-no-neutral-position-whether-sex-work-work/" target="_blank" rel="noreferrer">There is no neutral position on whether sex work is work</a> - Inga Thiemann</li>
  <li><a href="https://www.opendemocracy.net/en/beyond-trafficking-and-slavery/fence-sitting-and-its-discontents-fear-taking-stand-sex-work-us/" target="_blank" rel="noreferrer">It's time to get off the fence on sex workers' rights</a> - Sienna Baskin</li>
  <li><a href="https://68738d33-e198-469a-aa34-b8ce7e1b841b.filesusr.com/ugd/ebc7c4_7b2014bb10024ab68b18d0f4e9c9db2b.pdf" target="_blank" rel="noreferrer">Hit &amp; Run II The impact of anti-trafficking policy and practice on Sex Worker's Human Rights in Thailand</a> - empower foundation</li>
</ul>

<h3 id="books-on-sex-work">Books on Sex Work</h3>
<ul>
  <li><a href="https://bluestockings.com/item/JqRcpmKsPmFMJaJzYn5xhA" target="_blank" rel="noreferrer">Revolting Prostitutes: The Fight for Sex Workers' Rights</a> - Juno Mac and Molly Smith</li>
  <li><a href="https://bluestockings.com/item/xeiGnN8EGZAVavIokPHHqw" target="_blank" rel="noreferrer">We too, Essays on sex work and survival</a> - Edited by Natalie West, with Tina Horn</li>
  <li><a href="https://bookshop.org/books/thriving-in-sex-work-heartfelt-advice-for-staying-sane-in-the-sex-industry/9780998892030" target="_blank" rel="noreferrer">Thriving in Sex Work</a> - Lola Davina</li>
  <li><a href="https://bluestockings.com/item/5ZDiS8Mvp_gG_tm0J58nyQ" target="_blank" rel="noreferrer">Playing the Whore</a> - Melissa Gira Grant</li>
  <li><a href="https://crossroadsbooksonline.net/collections/sex-work" target="_blank" rel="noreferrer">Prostitutes Our Life</a> - Claude Jaget</li>
  <li><a href="https://www.bookdepository.com/Coming-Out-Like-a-Porn-Star/9780990557166" target="_blank" rel="noreferrer">Coming Out Like a Pornstar: Essays on Pornography, Protection and Privacy</a> - Jiz Lee</li>
  <li><a href="https://bluestockings.com/item/JqRcpmKsPmHkJiFPFCznKg" target="_blank" rel="noreferrer">Livable Intersections</a> - Sara M. Kallock</li>
  <li><a href="https://bluestockings.com/item/-gL7K3PX4_zEz6U1eBSbrA" target="_blank" rel="noreferrer">Sex at the margins</a> - Laura Maria Agustin</li>
  <li><a href="https://www.bookdepository.com/Come-Rita-Therese/9781760875022" target="_blank" rel="noreferrer">Come: A memoir</a> - Rita Terese</li>
  <li><a href="https://www.goodreads.com/book/show/36224357-sex-lies-statistics" target="_blank" rel="noreferrer">Sex Lies and Statistics</a> - Brooke Magnanti</li>
  <li><a href="https://bluestockings.com/item/vCQt68DQBH2rUClDhAl66Q" target="_blank" rel="noreferrer">Pleasure Activism: The Politics of Feeling Good</a> - Adrienne Marie Brown</li>
  <li><a href="https://bluestockings.com/item/VdT28uSLKvbLoXT7j4VlqQ" target="_blank" rel="noreferrer">Sex Workers Unite: A History of the Movement from Stonewall to SlutWalk</a> - Melinda Chateauvert</li>
  <li><a href="https://bluestockings.com/item/Zrikyo-JYmXsm843J_eSEQ" target="_blank" rel="noreferrer">Camming: Money, Power, and Pleasure in the Sex Work Industry</a> - Angela Jones</li>
  <li><a href="https://bluestockings.com/item/AGnWCzEdtw_zmiVsWtk6AA" target="_blank" rel="noreferrer">Sex Work Activism in Canada: Speaking Out, Standing Up</a> - Amy Lebovitch and Shawna Ferris</li>
  <li><a href="https://bluestockings.com/item/4pqUVl43P4Qwo5zjTURRYw" target="_blank" rel="noreferrer">Sex Work and the New Zealand Model</a> - Lynzi Armstrong and Gillian Abel</li>
  <li><a href="https://bluestockings.com/item/ZqRHd6Wdy5xZAcaq4r_obw" target="_blank" rel="noreferrer">Reading Sex Work</a> - Heather Berg</li>
  <li><a href="https://bluestockings.com/item/EpPBM6i8V1YkTDDc9nolHg" target="_blank" rel="noreferrer">Porn Work: Sex, Labor, and Late Capitalism</a> - Heather Berg</li>
  <li><a href="https://bluestockings.com/item/E_yaYonK-A-fSCUdbKOOSw" target="_blank" rel="noreferrer">Transpacific Attachments: Sex Work, Media Networks, and Affective Histories of Chineseness</a> - Lily Wong</li>
  <li><a href="https://bluestockings.com/item/lXK-6ow5TXL3IJ3PaSX1OA" target="_blank" rel="noreferrer">Capitalism on Campus: Sex Work, Academic Freedom and the Market</a> - Ron Roberts</li>
  <li><a href="https://bluestockings.com/item/CQFe_xiIvW4_9c562OFfAQ" target="_blank" rel="noreferrer">Transgender Sex Work and Society</a> - Larry Nuttbrock</li>
  <li><a href="https://bluestockings.com/item/D4Np_sHe9h2nc-nHm-7CrQ" target="_blank" rel="noreferrer">Getting Screwed: Sex Workers and the Law</a> - Alison Bass</li>
</ul>

<h3 id="how-to-help-sex-workers">How to help sex workers</h3>
<ul>
  <li><a href="https://www.vice.com/en/article/n7j94b/how-to-be-an-ally-to-sex-workers" target="_blank" rel="noreferrer">85 Ways to Make Sex Workers Lives a Little Easier</a> - femi babylon</li>
  <li><a href="https://mashable.com/article/how-to-help-sex-trafficking-survivors" target="_blank" rel="noreferrer">How to support sex trafficking survivors without harming consenting sex workers</a> - Mashable</li>
  <li><a href="/blog/friends-sex-worker-ally-help-whorephobia/">Are you friends with a sex worker? Here's what being a bestie - and an ally - really means</a> - Georgie Wolf</li>
  <li><a href="https://www.opensocietyfoundations.org/explainers/understanding-sex-work-open-society" target="_blank" rel="noreferrer">Understanding Sex Work in an Open Society</a> - Open Society</li>
  <li><a href="https://www.nswp.org/sites/nswp.org/files/StellaInfoSheetLanguageMatters.pdf" target="_blank" rel="noreferrer">Language Matters: Talking about Sex Work</a> - NSWP</li>
  <li><a href="https://www.swopbehindbars.org/be-an-ally" target="_blank" rel="noreferrer">Be an Ally to Sex Workers</a> - Swop Behind Bars</li>
  <li><a href="https://swopusa.org/wp-content/uploads/2019/02/How_to_be_an_ally_draft_2.pdf" target="_blank" rel="noreferrer">How to be an Ally to Sex Workers</a> - SWOP USA</li>
  <li><a href="https://chezstella.org/wp-content/uploads/2020/03/StellaInfoSheetAllies2013.pdf" target="_blank" rel="noreferrer">10 Ways to be a Great Ally to Sex Workers</a> - Stella</li>
  <li><a href="https://www.bustle.com/p/sex-workers-describe-the-policy-reforms-that-would-actually-help-them-19397460" target="_blank" rel="noreferrer">Sex Workers Tell Us What Support They Actually Need From Politicians</a> - Jo Yurcaba</li>
  <li><a href="https://www.pride.com/sex/2018/5/02/7-ways-support-sex-workers-wake-fosta-sesta-0" target="_blank" rel="noreferrer">7 Ways to Support Sex Workers in the Wake of FOSTA-SESTA</a> - Sophie Saint Thomas</li>
</ul>

<h3 id="resources-for-allies">Resources for Allies</h3>
<ul>
  <li><a href="https://www.youtube.com/watch?v=9cErWVFvdus" target="_blank" rel="noreferrer">What Sex Workers Wish the Public Knew</a> - The Archive</li>
  <li><a href="https://www.youtube.com/watch?v=prDs46A6tC8" target="_blank" rel="noreferrer">Sex Workers Reveal how they got Started in the Industry</a> - The Archive</li>
  <li><a href="https://www.youtube.com/watch?v=N3OWdQYJnhM" target="_blank" rel="noreferrer">Sex Workers Share their Funniest Stories</a> - The Archive</li>
  <li><a href="https://www.youtube.com/watch?v=y2RP9OuMk7I" target="_blank" rel="noreferrer">How Sex Workers Separate Client and Personal Sexual Relationships</a> - The Archive</li>
  <li><a href="https://www.youtube.com/watch?v=FhxH9GHO9ew" target="_blank" rel="noreferrer">Sex Workers on Decriminalisation</a> - The Archive</li>
  <li><a href="https://www.frieze.com/article/how-can-galleries-support-artist-sex-workers" target="_blank" rel="noreferrer">How Can Galleries Support Artist Sex Workers?</a> - Babeworld</li>
</ul>

<h3 id="websites-and-digital-magazines-on-sex-work">Websites and digital magazines on Sex Work</h3>
<ul>
  <li><a href="https://peepshowmagazine.com/" target="_blank" rel="noreferrer">Peepshow Magazine</a></li>
  <li><a href="http://titsandsass.com/" target="_blank" rel="noreferrer">Titts and Sass</a></li>
  <li><a href="https://www.tosjournal.com/" target="_blank" rel="noreferrer">TOS Journal</a></li>
  <li><a href="https://hackinghustling.org/" target="_blank" rel="noreferrer">Hacking and Hustling</a></li>
  <li><a href="https://www.petitmortmag.com/" target="_blank" rel="noreferrer">Petit Mort Mag</a></li>
  <li><a href="https://maggiemcneill.wordpress.com/" target="_blank" rel="noreferrer">The Honest Courtesan</a></li>
  <li><a href="https://sugarworldwide.com/" target="_blank" rel="noreferrer">Sugar Worldwide</a></li>
  <li><a href="https://vixentemple666.wixsite.com/website" target="_blank" rel="noreferrer">Vixen Temple</a></li>
  <li><a href="https://www.xbiz.com/" target="_blank" rel="noreferrer">Xbiz</a></li>
</ul>

<h3 id="podcasts-on-sex-work">Podcasts on Sex Work</h3>
<ul>
  <li><a href="https://www.iheart.com/podcast/256-swopcast-43041452/" target="_blank" rel="noreferrer">SWOPcast</a></li>
  <li><a href="https://nothustlingpod.libsyn.com/" target="_blank" rel="noreferrer">When We're Not Hustling</a></li>
  <li><a href="https://oldprosonline.org/" target="_blank" rel="noreferrer">Old Pros</a></li>
  <li><a href="https://peepshowmagazine.com/peepshowpodcast/" target="_blank" rel="noreferrer">Peepshow podcast</a></li>
  <li><a href="https://tunein.com/podcasts/Health--Wellness-Podcasts/The-Whorecast-p1135097/" target="_blank" rel="noreferrer">The Whorecast</a></li>
  <li><a href="https://www.spreaker.com/show/bbw-badgirl-isabella-martin" target="_blank" rel="noreferrer">BBW BadGirl With Isabella Martin</a></li>
  <li><a href="https://www.thewhoresofyore.com/about.html" target="_blank" rel="noreferrer">The Whores of Yore</a></li>
  <li><a href="https://player.fm/series/the-art-of-the-hook-up" target="_blank" rel="noreferrer">The Art of the Hookup</a></li>
  <li><a href="https://player.fm/series/stripped-by-sia" target="_blank" rel="noreferrer">Stripped by SIA</a></li>
  <li><a href="https://anchor.fm/thewholesomewhores" target="_blank" rel="noreferrer">The Wholesome Whores Podcast</a></li>
  <li><a href="https://player.fm/series/the-oldest-profession" target="_blank" rel="noreferrer">The Oldest Profession</a></li>
  <li><a href="https://player.fm/series/series-2850938" target="_blank" rel="noreferrer">A Sex Workers Guide to the Galaxy</a></li>
  <li><a href="https://somebodyyoupod.buzzsprout.com/" target="_blank" rel="noreferrer">Somebody You Love</a></li>
  <li><a href="https://fullservicepod.libsyn.com/" target="_blank" rel="noreferrer">The Full Service Podcast</a></li>
  <li><a href="https://open.spotify.com/show/7iighHJTDnf0nwqCbzPXQy" target="_blank" rel="noreferrer">The Performers Pod</a></li>
  <li><a href="https://player.fm/series/candy-girl" target="_blank" rel="noreferrer">Candy Girl</a></li>
  <li><a href="https://player.fm/series/self-help-for-sex-workers" target="_blank" rel="noreferrer">Self Help for Sex Workers</a></li>
  <li><a href="https://player.fm/series/on-the-business-of-sex" target="_blank" rel="noreferrer">On the Business of Sex</a></li>
  <li><a href="https://player.fm/series/the-original-sex-sells-podcast" target="_blank" rel="noreferrer">The Original Sex Sells Podcast</a></li>
  <li><a href="https://player.fm/series/good-pornin-america" target="_blank" rel="noreferrer">Good Pornin' America</a></li>
  <li><a href="https://player.fm/series/snarky-harlots" target="_blank" rel="noreferrer">Snarky Harlots</a></li>
  <li><a href="http://whyarepeopleintothat.com/tag/podcast/" target="_blank" rel="noreferrer">Why are people into that?</a></li>
  <li><a href="https://player.fm/series/candid-companion" target="_blank" rel="noreferrer">Candid Companion</a></li>
  <li><a href="https://girlsonporn.com/" target="_blank" rel="noreferrer">Girls Do Porn</a></li>
  <li><a href="https://www.buzzsprout.com/1622689" target="_blank" rel="noreferrer">Vixen Temple</a></li>
  <li><a href="https://itssohard.info/" target="_blank" rel="noreferrer">It's so hard</a></li>
  <li><a href="https://www.nolifeskills.com/" target="_blank" rel="noreferrer">No Life Skills</a></li>
  <li><a href="https://www.areyouavailable.space/" target="_blank" rel="noreferrer">Are you available?</a></li>
  <li><a href="https://www.strippersintheattic.com/" target="_blank" rel="noreferrer">Strippers in the Attic</a></li>
  <li><a href="https://podcasts.apple.com/au/podcast/yes-a-stripper-podcast/id1496266127" target="_blank" rel="noreferrer">Yes, a Stripper podcast</a></li>
  <li><a href="https://open.spotify.com/show/6EnZpjBGdsPbP9YRE0cC8U" target="_blank" rel="noreferrer">Sex Cult Radio</a></li>
</ul>

<h3 id="sex-positive-csa-and-anti-trafficking-organisations">Sex positive CSA and anti trafficking Organisations</h3>
<ul>
  <li><a href="https://prostasia.org/" target="_blank" rel="noreferrer">Prostasia Foundation</a></li>
  <li><a href="http://heal2end.org/home/" target="_blank" rel="noreferrer">The Heal Project</a></li>
  <li><a href="https://www.freedomunited.org/" target="_blank" rel="noreferrer">Freedom United</a></li>
  <li><a href="https://www.gaatw.org/" target="_blank" rel="noreferrer">Global Alliance Against Traffic in Women</a></li>
</ul>

<h3 id="books-on-human-trafficking">Books on Human Trafficking</h3>
<ul>
  <li><a href="https://www.goodreads.com/book/show/53425734-the-truth-about-modern-slavery" target="_blank" rel="noreferrer">The Truth About Modern Slavery</a> - Emily Kenway</li>
  <li><a href="https://www.goodreads.com/book/show/26113718-threadbare" target="_blank" rel="noreferrer">Threadbare: Clothes, Sex and Trafficking</a> - Anne Elizabeth Moore</li>
  <li><a href="https://www.goodreads.com/book/show/855388.Children_in_the_Global_Sex_Trade" target="_blank" rel="noreferrer">Children of the Global Sex Trade</a> - Julia O'Connell Davidson</li>
  <li><a href="https://www.goodreads.com/book/show/15999613-sex-trafficking-scandal-and-the-transformation-of-journalism-1885-191" target="_blank" rel="noreferrer">Sex Trafficking, Scandal and the Transformation of Journalism</a> - Gretchen Soderlund</li>
  <li><a href="https://www.booktopia.com.au/the-child-catchers-kathryn-joyce/book/9781586489427.html" target="_blank" rel="noreferrer">The Child Catchers: Rescue, Trafficking, and the New Gospel of Adoption</a> - Kathryn Joyce</li>
</ul>

<h3 id="podcasts-on-human-trafficking">Podcasts on Human Trafficking</h3>
<ul>
  <li><a href="https://podcasts.apple.com/au/podcast/in-conversation-emily-kenway-truth-about-modern-slavery/id1250599915" target="_blank" rel="noreferrer">In Conversation with Emily Kenway: The Truth About Modern Slavery</a></li>
  <li><a href="https://www.stitcher.com/podcast/michael-hobbes/youre-wrong-about/e/65528268" target="_blank" rel="noreferrer">You're wrong about: Human Trafficking</a></li>
  <li><a href="https://podcasts.apple.com/us/podcast/wayfair-and-human-trafficking-statistics/id1380008439" target="_blank" rel="noreferrer">You're wrong about: Wayfair and Human Trafficking Statistics</a></li>
  <li><a href="https://gimletmedia.com/shows/reply-all/o2ho97" target="_blank" rel="noreferrer">Reply All: No more safe harbour</a></li>
  <li><a href="https://player.fm/series/the-prostasia-conversations" target="_blank" rel="noreferrer">The Prostasia Conversations</a></li>
  <li><a href="https://anchor.fm/nathan-allebach/episodes/66-Debunking-Sex-Trafficking-Myths-and-Misinformation-with-Elizabeth-Nolan-Brown-eqo6mj" target="_blank" rel="noreferrer">Debunking Sex Trafficking Myths and Misinformation with Elizabeth Nolan Brown</a></li>
  <li><a href="https://www.iheart.com/podcast/1119-there-are-no-girls-on-the-65877505/episode/disinformed-were-wrong-about-trafficking-w-81707979/" target="_blank" rel="noreferrer">DISINFORMED: We're wrong about trafficking w/ Michael Hobbes</a></li>
  <li><a href="https://www.wnycstudios.org/podcasts/otm/segments/debunking-child-sex-trafficking-trope" target="_blank" rel="noreferrer">Debunking Headlines About 'Child Sex Trafficking Busts'</a></li>
</ul>

<h3 id="resources-for-sex-workers">Resources for Sex workers</h3>
<ul>
  <li><a href="https://issuu.com/usprostitutescollective/docs/final_uspros_kyr_brochure" target="_blank" rel="noreferrer">Know Your Rights: Protection, Justice, Compensation - For Sex Workers &amp; Formerly Incarcerated People</a> - US Prostitutes Collective with HIPS DC</li>
  <li><a href="https://apagunion.com/performer-concerns/social-media-discrimination/instagram-discrimination/" target="_blank" rel="noreferrer">APAG Instagram discrimination form</a></li>
  <li><a href="https://apagunion.com/performer-concerns/only-fans-issue/" target="_blank" rel="noreferrer">APAG OnlyFans issue form</a></li>
  <li><a href="https://apagunion.com/performer-concerns/" target="_blank" rel="noreferrer">APAG performer concerns form</a></li>
  <li><a href="https://www.reddit.com/r/SexWorkers/comments/kkge70/howto_get_started_as_a_sexworker_faq/" target="_blank" rel="noreferrer">How-to Get Started as a Sexworker FAQ</a></li>
  <li><a href="https://ozinlondon.co.uk/how-to-get-started-as-a-male-sexworker/" target="_blank" rel="noreferrer">How to get started as a male sex worker</a></li>
  <li><a href="https://www.melrosemichaels.com/post/how-to-protect-yourself-when-speaking-to-press-part-1" target="_blank" rel="noreferrer">How to Protect Yourself When Speaking to Press, Part 1</a> - Mike Stabile</li>
  <li><a href="https://www.melrosemichaels.com/post/how-to-protect-yourself-when-speaking-to-press-part-2" target="_blank" rel="noreferrer">How to Protect Yourself When Speaking to Press, Part 2</a> - Mike Stabile</li>
  <li><a href="https://www.melrosemichaels.com/post/how-to-handle-a-hostile-interview-courtesy-of-the-bbc" target="_blank" rel="noreferrer">How to Handle a Hostile Interview (Courtesy of the BBC)</a> - Mike Stabile</li>
  <li><a href="https://www.melrosemichaels.com/tools-and-resources" target="_blank" rel="noreferrer">Sex Work CEO</a> - Melrose Michaels</li>
  <li><a href="https://www.vicinclusivepractitioners.com/" target="_blank" rel="noreferrer">Victorian Inclusive Practitioners</a> (VIC, Aus only)</li>
  <li><a href="/blog/are-you-dating-a-sex-worker-heres-how-to-be-a-better-partner/">Are you dating a sex worker? Here's how to be a better partner</a> - Georgie Wolf</li>
  <li><a href="https://melmagazine.com/en-us/story/so-youre-dating-a-sex-worker" target="_blank" rel="noreferrer">So you're dating a sex worker</a> - Andre Shakti</li>
  <li><a href="http://christianbvega.blogspot.com/2013/04/how-to-date-sex-worker.html" target="_blank" rel="noreferrer">How to date a sex worker</a> - Christian B Vega</li>
  <li><a href="https://lifehacker.com/how-to-make-money-for-porn-beyond-onlyfans-1846605493" target="_blank" rel="noreferrer">How to Make Money from Porn, Beyond OnlyFans</a> - Jessie Sage</li>
  <li><a href="https://www.nswp.org/sex-work-laws-map" target="_blank" rel="noreferrer">A Global Map of Sex Work Laws</a> - NSWP</li>
  <li><a href="https://sultrymissem.com/coming-out-to-the-parents" target="_blank" rel="noreferrer">Coming out to the Parents</a> - Sultry Miss Em</li>
  <li><a href="https://hackinghustling.org/account-shutdown-harm-reduction-guide/" target="_blank" rel="noreferrer">Account Shutdown Harm Reduction Guide</a> - Hacking and Hustling</li>
  <li><a href="https://titsandsass.com/category/ask-ms-harm-reduction/" target="_blank" rel="noreferrer">Dear Ms Harm Reduction</a> - Tits and Sass</li>
  <li><a href="https://hackinghustling.org/wp-content/uploads/2019/10/hh-safety-poster-001-1.pdf" target="_blank" rel="noreferrer">Online Worker Safety Hazards and Cautions</a> - Hacking and Hustling</li>
  <li><a href="https://issuu.com/harmreduction/docs/malesexworkhandbook/1" target="_blank" rel="noreferrer">Male Sex Work Handbook</a> - HOOK and Harm Reduction Coalition</li>
</ul>

<h3 id="resources-for-clients">Resources for Clients</h3>
<ul>
  <li><a href="https://www.reddit.com/r/SexWorkers/comments/hzivvb/how_to_find_a_safe_provider/" target="_blank" rel="noreferrer">How to find a safe provider</a></li>
  <li><a href="/blog/tag/client-resources/">The Tryst.link client guide</a></li>
  <li><a href="https://www.satisfactionproject.com/course/" target="_blank" rel="noreferrer">Satisfaction project</a> - Georgie Wolf</li>
  <li><a href="https://www.buzzfeed.com/jessiesage/how-to-reach-out-to-a-sex-worker" target="_blank" rel="noreferrer">The Dos And Don'ts Of Reaching Out To A Sex Worker, As Told By Sex Workers</a> - Jessie Sage</li>
</ul>

<h3 id="sex-worker-calendar-days">Sex Worker Calendar Days</h3>
<p>For both days, most sex worker groups take part in celebration and recognition with events organized around the world. The best way to see what's happening in your area is to check in with your local Sex Worker group which you can find below.</p>
<p><strong>International Sex Workers Rights Day</strong> - March 3rd marks International Sex Workers Rights Day. Despite progress in many other marginalised sectors such as the queer community, sex workers are still fighting for basic human rights in many places around the world.</p>
<p><strong>International Whore's Day</strong> - On June 2nd each year, sex workers and allies from around the globe march, educate, rally and celebrate the industry. With marches organized worldwide, this is an international day of recognition and fighting for rights, decriminalization and more.</p>
<p><strong>Sex worker Pride Day</strong> - Starting in 2019, Sex Worker Pride Day is the September 14th of each year. On this day we aim to further amplify the voices within our extremely diverse community and celebrate the incredible achievements of the sex workers rights movement.</p>
<p><strong>International Day To End Violence against Sex Workers</strong> - Each year on December 17th we bring attention to the hate crimes committed against sex workers. We come together to remember those who have lost their lives to hate and recognise the ongoing struggle for empowerment, visibility and rights.</p>
<p>Please check out our <a href="/blog/tag/sex-worker-resources/">sex worker resources blog tag</a> for more articles on this topic!</p>
    `.trim(),
  },
  'escort-terms-owo-fbsm-bbbj': {
    title: 'Escort Terms',
    heroImage: 'https://tryst-blog-assets.a4cdn.org/2026/04/escort_terms.png',
    bodyHtml: `
<p><em>This article was updated in 2026 to reflect new terms and revised definitions.</em></p>
<p>Slang and abbreviations have been used by sex workers for as long as there has been a sex industry. To keep ourselves safe, and to communicate with one another and our clientele, we've had to create a language of our own.</p>
<p>Tryst.link is sex worker-run, so we know that communication is an extremely important part of any intimate meeting. We've produced this glossary of terms to help fellow sex workers and their clients understand each other!</p>

<h3 id="why-is-it-important-to-use-the-right-terminology">Why is it important to use the right terminology?</h3>
<p>Using the right terminology and abbreviations means that communication between clients and providers is clear and easy. Knowing the right escort abbreviations helps to create an understanding of the services that workers are providing. It also helps to know about the language sex workers use to identify themselves to avoid causing any confusion in your communication.</p>

<h3 id="queer-terms">Queer terms</h3>
<p>We recognise that we exist in a queer space, as a much higher percentage of workers are queer than the general public. We've included the terms that queer people, as well as queer sex workers, use to describe themselves and their services.</p>

<h2 id="escort-terms-glossary">Escort terms glossary</h2>
<ul>
  <li><strong>Abolitionist</strong> – A person—often a so-called 'feminist'—who believes that sex work is inherently exploitative and akin to slavery, and should be abolished. Also referred to as "anti-sex", "prohibitionist feminists" and/or "anti-sex workers' rights feminists", abolitionists focus on the abolition of sex work, rather than advancing the human and labour rights of sex workers.</li>
  <li><a href="/blog/all-about-anal-an-introduction-to-butt-play-with-escort-carla-rinaldi/"><strong>Anal play</strong></a> – Sexual play with the anus; includes toys and anal sex</li>
  <li><a href="/blog/all-about-anal-an-introduction-to-butt-play-with-escort-carla-rinaldi/"><strong>Anal sex</strong></a> – Penetration of the anus</li>
  <li><strong>ATM</strong> – Ass to mouth; moving sexual contact from anus to the mouth</li>
  <li><strong>BJ</strong> – Blowjob; oral sex</li>
  <li><strong>BBBJ</strong> – Bareback blowjob; a blowjob without protection</li>
  <li><strong>BBBJTC</strong> – Bareback blowjob to completion; a blowjob, without protection, to ejaculation</li>
  <li><a href="/search?body_type%5B%5D=bbx"><strong>BBW</strong></a> – big, beautiful woman</li>
  <li><strong>BLS</strong> – Balls lick-and-suck</li>
  <li><strong>B&amp;D</strong> – Bondage and Discipline; practices centered on restraint, rules and/or correction</li>
  <li><a href="/search?type%5B%5D=bdsm"><strong>BDSM</strong></a> – Bondage and Discipline, Sadism and Masochism</li>
  <li><strong>BNG</strong> – Bang and Go; straight to sex, minimal chat</li>
  <li><strong>Bondage</strong> – Restraining or tying up a partner during BDSM play</li>
  <li><strong>Brazilian</strong> – Waxing of the pubic area to remove all hair</li>
  <li><strong>CBT</strong> – Cock and Ball Torture; pain or restriction applied to the penis</li>
  <li><strong>CD</strong> – Crossdressing</li>
  <li><strong>CFS</strong> – Covered Full Service; complete sex with protection, usually with penetration</li>
  <li><strong>CIM</strong> – Cum in Mouth</li>
  <li><strong>CIMWS</strong> – Cum in Mouth, with Swallow</li>
  <li><strong>Cisgender or Cis</strong> – Description of a person who identifies with the sex they were assigned at birth</li>
  <li><strong>CBJ</strong> – Covered blowjob; blowjob with protection</li>
  <li><strong>COB</strong> – Cum on Body</li>
  <li><strong>COF</strong> – Cum on Face</li>
  <li><a href="/escorts/categories/mature"><strong>Cougar</strong></a> – Mature woman typically seeking a younger man</li>
  <li><strong>DATY</strong> – "Dining at the Y"; oral sex performed on a vagina</li>
  <li><strong>DATO</strong> – "Dining at the Orifice"; oral sex performed on a person's anus</li>
  <li><a href="/blog/equal-protection-under-the-law-why-sex-work-decrim-matters-everywhere/"><strong>Decrim or Decriminalization</strong></a> – The act of removing criminal classification from sex worker, something sex workers globally have been advocating for for decades in order to reduce harm, violence, and exploitation</li>
  <li><strong>DFK</strong> – Deep French kissing</li>
  <li><strong>Dirty talk</strong> – Creative language used during sex</li>
  <li><strong>DP</strong> – Double penetration</li>
  <li><strong>DDP</strong> – Double-digit penetration; one finger in the vagina and one in the anus</li>
  <li><strong>DT</strong> – Deep throat</li>
  <li><strong>Doggy style</strong> – Sexual position where one person penetrates the other from behind</li>
  <li><strong>Dominas</strong> – Latin word meaning "mistress"</li>
  <li><strong>Dominatrix/Domme</strong> – A femme person who takes on a dominating role during BDSM play</li>
  <li><strong>Dom</strong> – A masculine person who takes on a dominating role during BDSM play</li>
  <li><a href="https://www.patreon.com/posts/99-things-to-35381259" target="_blank" rel="noreferrer"><strong>Erotic Laborer</strong></a> – Umbrella term for different types of sex workers, including those engaging in sugaring, stripping, camming, escorting, and/or pro-BDSM</li>
  <li><strong>Escort</strong> – A person who provides companionship and/or sexual services for a fee</li>
  <li><strong>Facial</strong> – The act of ejaculating on a person's face</li>
  <li><strong>Facesitting</strong> – Receiving sexual stimulation by sitting on a person's face</li>
  <li><a href="/search?type%5B%5D=massage"><strong>FBSM</strong></a> – Full Body Sensual Massage</li>
  <li><strong>FE</strong> – Female Ejaculation</li>
  <li><strong>Feminine Presenting/Masculine Presenting</strong> – Terms used to describe a person's outward gender expression—how they appear to others—in ways culturally associated with femininity or masculinity.</li>
  <li><strong>Femme</strong> – Typically describes a feminine-presenting queer person</li>
  <li><strong>Fire and ice</strong> – Giving oral sex while switching between something hot and something cold</li>
  <li><strong>Fisting</strong> – Penetration of the anus or the vagina with a fist</li>
  <li><strong>FK</strong> – French Kissing; see also DFK and LFK</li>
  <li><a href="/blog/fosta-sesta-101-and-the-fallout-for-sex-workers/"><strong>FOSTA/SESTA</strong></a> – U.S. legislation that stands for the "Fight Online Sex Trafficking Act/ Stop Enabling Sex Traffickers Act". A recent amendment ultimately making sex work more dangerous for sex workers globally and the internet less safe for everyone.</li>
  <li><strong>French</strong> – Oral sex</li>
  <li><strong>FS</strong> – Full service; A complete sexual experience, usually including penetrative sex</li>
  <li><a href="/blog/ftm-the-label/"><strong>FtM (F2M)</strong></a> – Female to Male, a term for transgender men that's often used in porn. Outside the sex industry, it's largely considered outdated due to its focus on assigned sex.</li>
  <li><a href="/blog/girlfriend-experience-and-porn-star-experience-the-facts-vs-the-myths/"><strong>GFE aka Girlfriend Experience</strong></a> – a style of escort service that's intended to resemble an idealised romantic date.</li>
  <li><a href="/nonbinary-escorts"><strong>Genderfluid</strong></a> – The gender identity of people whose relationship to gender changes from time to time</li>
  <li><a href="/nonbinary-escorts"><strong>Genderqueer</strong></a> – A gender identity outside of the male/female binary</li>
  <li><strong>Greek</strong> – Anal Sex</li>
  <li><strong>Happy ending</strong> – Typically a massage that ends with a hand job</li>
  <li><strong>HH</strong> – Half hour</li>
  <li><strong>HJ</strong> – Handjob</li>
  <li><strong>Hustling</strong> – Working hard</li>
  <li><strong>Italian</strong> – Rubbing the penis between the buttocks</li>
  <li><a href="https://isna.org/faq/what_is_intersex/" target="_blank" rel="noreferrer"><strong>Intersex</strong></a> – A term used for variations in sex characteristics; a person born with a reproductive or sexual anatomy that doesn't fit typical, binary definitions of male or female bodies.</li>
  <li><strong>John</strong> – A client</li>
  <li><strong>Legalization</strong> – Often confused with decriminalization, legalization makes something lawful provided it meets the required legal obligations</li>
  <li><strong>LFK</strong> – Light French kissing</li>
  <li><strong>LK</strong> – Light kissing</li>
  <li><strong>LGBTIQA+</strong> – Lesbian Gay Bisexual Trans Intersex Queer Asexual +</li>
  <li><strong>MtF (M2F)</strong> – Male to Female, a term for transgender women that's often used in porn. Outside the sex industry, it's largely considered outdated due to its focus on assigned sex.</li>
  <li><a href="/escorts/categories/mature"><strong>MILF</strong></a> – Mother I'd Like to Fuck</li>
  <li><strong>Mistress</strong> – A femme person who takes on a dominating role during BDSM play</li>
  <li><strong>MFF</strong> – Male Female Female; usually in the context of threesomes</li>
  <li><strong>MMF</strong> – Male Male Female; usually in the context of threesomes</li>
  <li><strong>Monogamy</strong> – The practice of having only one romantic or sexual partner</li>
  <li><strong>MPOS</strong> – Multiple Positions Oral Sex; oral sex performed in more than one position during a session</li>
  <li><strong>Mutual masturbation</strong> – Two people masturbating together</li>
  <li><strong>Mutual French</strong> – Two people giving and receiving oral sex</li>
  <li><strong>Mutual natural French</strong> – Two people giving and receiving oral sex without protection</li>
  <li><strong>MSOG</strong> – Multiple Shots on Goal; meaning a sex worker is able to give a client multiple orgasms</li>
  <li><strong>Mx</strong> – A title that a non-binary person might use (as opposed to Mr or Ms)</li>
  <li><strong>Natural bush</strong> – Unshaven or substantial pubic hair</li>
  <li><strong>Non-monogamy</strong> – An intimate sexual and/or emotional relationship involving more than two people.</li>
  <li><a href="/nonbinary-escorts"><strong>Non-binary</strong></a> – A spectrum of gender identities outside the male/female binary</li>
  <li><strong>Open relationship</strong> – Also known as a "non-exclusive relationship"; a form of non-monogamy</li>
  <li><strong>OWO</strong> – Oral With Out; a blowjob without protection</li>
  <li><a href="/search?type%5B%5D=online"><strong>OF</strong></a> – OnlyFans platform</li>
  <li><a href="/search?type%5B%5D=online"><strong>Online Only</strong></a> – The provider only provides services via online mediums such as OnlyFans and cam sites.</li>
  <li><strong>Pansexual</strong> – A person attracted to all gender identities</li>
  <li><strong>Party</strong> – A "party" booking may include illicit drugs</li>
  <li><strong>PNDP</strong> – Please No Dick Pics</li>
  <li><strong>Porn Performer/Porn Star</strong> – A person who performs sexually on film</li>
  <li><a href="/blog/girlfriend-experience-and-porn-star-experience-the-facts-vs-the-myths/"><strong>Porn Star Experience</strong></a> or PSE – Typically a sexual experience inspired by common pornography</li>
  <li><strong>Punter</strong> – A client</li>
  <li><a href="/blog/tag/lgbtqia/"><strong>Queer</strong></a> – A person who is not strictly heterosexual</li>
  <li><strong>QV</strong> – Quick Visit</li>
  <li><a href="/blog/roleplaying-basics/"><strong>Role play</strong></a> – Individuals engaging in sex while acting out specified roles</li>
  <li><strong>Rimming</strong> – Orally gratifying a person's anus</li>
  <li><strong>Russian</strong> – Rubbing the penis between breasts, sometimes until ejaculation (also known as Spanish)</li>
  <li><strong>SAAB</strong> – Sex Assigned At Birth</li>
  <li><strong>Snowballing</strong> – The act of passing semen from one person's mouth to another</li>
  <li><strong>Spanish</strong> – Rubbing the penis between breasts, sometimes until ejaculation (also known as Russian)</li>
  <li><strong>Spit roasting</strong> – Giving oral sex to one individual while being penetrated from behind by another</li>
  <li><strong>Squirting</strong> – Female ejaculation during orgasm</li>
  <li><strong>Strap on</strong> – A dildo designed to strap on to a person</li>
  <li><strong>Stripper</strong> – A person whose occupation is to perform striptease in an entertainment venue such as a club</li>
  <li><strong>Striptease</strong> – An erotic dance that involves taking clothes off</li>
  <li><strong>Sub</strong> – Someone who fulfils the submissive role during BDSM play</li>
  <li><a href="/blog/sugaring-is-sex-work-my-experience-as-a-sugar-baby/"><strong>Sugaring</strong></a> – A relationship (often sugar baby/sugar daddy) in which one party financially supports the other party in exchange for companionship and often sexual intimacy.</li>
  <li><strong>SW</strong> – Sex Worker(s)</li>
  <li><a href="/blog/have-faith-that-what-youre-doing-has-an-impact-lucie-bee-on-defending-sex-work-from-swerfs-trolls-and-the-painfully-ignorant/"><strong>SWERF</strong></a> – A Sex Worker Exclusionary Radical Feminist or a SWERF is person who is fundamentally opposed to sex work despite ascribing to feminism. SWERFs are often abolitionists (see Abolitionist) who do not believe that sex workers can be autonomous.</li>
  <li><strong>Tea bagging</strong> – Placing the scrotum into the mouth</li>
  <li><strong>TERF</strong> – A Trans Exclusionary Radical Feminist or a TERF is a person who, despite ascribing to feminism, is opposed to the rights of transgender individuals.</li>
  <li><strong>Top</strong> – Someone who fulfils the dominant role during sex or BDSM play</li>
  <li><strong>Toy show</strong> – A masturbation toy show often involving dildos and/or vibrators</li>
  <li><a href="/blog/tag/trans/"><strong>Transgender</strong></a> – A gender description of a person who is going through or has completed a gender transition</li>
  <li><a href="/blog/tag/trans/"><strong>Trans</strong></a> – An umbrella term covering identities that transgress binary gender norms</li>
  <li><strong>Tromboning</strong> – A sexual act that involves giving a person's anus oral sex while masturbating their penis</li>
  <li><strong>TTM</strong> – Testicular Tongue Massage; using the tongue to stimulate a person's testicles.</li>
  <li><a href="/blog/whorearchy-101-sex-work/"><strong>Whorearchy</strong></a> – A hierarchy that ranks sex workers on social acceptability, type of work and/or status, perpetuating lateral violence and undermining solidarity.</li>
  <li><a href="/blog/whorephobia-within-sex-work-when-sex-workers-shame-other-sex-workers/"><strong>Whorephobia</strong></a> – A term that refers to the stereotypes, stigma, and marginalization sex workers face, stemming from a fear and hatred of sex workers</li>
  <li><strong>YMMV</strong> – Your Mileage May Vary; experiences may differ from worker to worker</li>
</ul>

<h3 id="terms-you-should-not-use-unless-you-are-a-sex-worker">Terms you should not use unless you are a sex worker</h3>
<p>Below is a list of terms which should not be used by non sex working individuals. As sex workers are an extremely diverse group of individuals, and much of the current discourse has been presented by mainly white sex workers, some sex workers may prefer to use terms outside of "sex worker" to describe their work. Depending on your positionality within the industry, some terms for sex work are inappropriate—even for some sex workers—to use.</p>
<p>If you hear non sex workers using these terms, call them out! Derogatory language contributes to the violence against us. Most importantly, listen to other sex workers if you are called out for saying something offensive.</p>
<ul>
  <li><a href="https://anyakorolyov.medium.com/prostitute-is-a-slur-1754b2d83756" target="_blank" rel="noreferrer"><strong>Prostitute</strong></a> — from the Latin <em>prostitut</em>, loosely defined as "exposed publicly, offered for sale". This is a term used to criminalise our work and perpetuate harmful stereotypes. Those who oppose the consensual selling and buying of sexual services between adults often use this term because of its negative connotations and proximity to law enforcement.</li>
  <li><strong>Hooker/Whore/Harlot</strong> – these are misogynistic slurs to describe a person who is promiscuous and are intended to degrade women's sexuality.</li>
  <li><strong>Hoe/Heaux/Thot</strong> – these terms should only be used by Black sex workers as they originated in the African-American vernacular, and have significant cultural and historical contexts</li>
  <li><strong>Girls/Working girls/Call girls</strong> – while these are not slurs, using the term 'girls' when describing sex workers should be avoided as this fails to acknowledge the gender diversity of the sex industry, while also infantilising the experiences of adult women.</li>
</ul>

<p>For more reading on terminology used in and around the sex industry, please check out:</p>
<ul>
  <li>Heauxthots: <a href="https://medium.com/heauxthots/heauxthots-de%EF%AC%81ned-de%EF%AC%81ners-my-thoughts-on-common-terminology-around-erotic-labor-trafficking-f9df45ea2b9a" target="_blank" rel="noreferrer">Defined/Definers: My thoughts on common terminology around erotic labor &amp; trafficking</a></li>
  <li><a href="https://www.opensocietyfoundations.org/explainers/understanding-sex-work-open-society" target="_blank" rel="noreferrer">Understanding Sex Work in an Open Society</a></li>
  <li><a href="https://www.nswp.org/sites/nswp.org/files/StellaInfoSheetLanguageMatters.pdf" target="_blank" rel="noreferrer">Language Matters: Talking about sex work</a></li>
</ul>

<hr/>

<h3 id="are-you-a-sex-worker-with-a-story">Are you a sex worker with a story, opinion, news, or tips to share? We'd love to hear from you!</h3>
<p>We started the tryst.link sex worker blog to help amplify those who aren't handed the mic and bring attention to the issues ya'll care about the most. Got a tale to tell?</p>
<p><a href="/blog/sex-worker-blog-pitch-tryst-blog/" class="blog-post__cta">Get involved!</a></p>
    `.trim(),
  },
}

function BlogPostPage({ slug, go }: { slug: string; go: (path: string) => void }) {
  const post = BLOG_POSTS[slug]
  const nav = (path: string) => (e: ReactMouseEvent) => {
    e.preventDefault()
    setDrawerOpen(false)
    go(path)
  }
  const [searchOpen, setSearchOpen] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)
  useEffect(() => {
    if (!searchOpen) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setSearchOpen(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [searchOpen])
  if (!post) {
    return (
      <section className="blog-post">
        <div className="blog-post__wrap">
          <h1>Post not found</h1>
          <p>Sorry, the article you're looking for doesn't exist.</p>
          <p><a href="/blog" onClick={nav('/blog')}>Back to the blog</a></p>
        </div>
      </section>
    )
  }
  return (
    <section className="blog-post">
      <header className="blog-post__header">
        <a href="/blog" className="blog-post__logo-link" onClick={nav('/blog')}>
          <img src="https://tryst-blog-assets.a4cdn.org/2021/06/website-light-1.png" alt="Tryst.link Blog" />
        </a>
        <button
          type="button"
          className={`blog-post__hamburger${drawerOpen ? ' is-open' : ''}`}
          aria-label={drawerOpen ? 'Close menu' : 'Open menu'}
          onClick={() => setDrawerOpen(v => !v)}
        >
          <span /><span /><span />
        </button>
        <nav className={`blog-post__nav${drawerOpen ? ' is-open' : ''}`}>
          <a href="/blog" onClick={nav('/blog')}>Home</a>
          <a href="/blog/tag/articles/" onClick={nav('/blog')}>Articles</a>
          <a href="/blog/tag/interviews/" onClick={nav('/blog')}>Interviews</a>
          <a href="/blog/tag/allyship-resources/" onClick={nav('/blog')}>Allyship resources</a>
          <a href="/blog/tag/client-resources/" onClick={nav('/blog/client-resources')}>Client resources</a>
          <a href="/blog/about-us/" onClick={nav('/blog')}>About Us</a>
          <a href="/blog/sex-worker-blog-pitch-tryst-blog/" onClick={nav('/blog')}>Write for us</a>
          <a href="/" onClick={nav('/')}>Find escorts</a>
          <button type="button" className="blog-post__nav-search" aria-label="search" onClick={() => { setDrawerOpen(false); setSearchOpen(true) }}>
            <svg width="20" height="20" fill="none" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M14.949 14.949a1 1 0 0 1 1.414 0l6.344 6.344a1 1 0 0 1-1.414 1.414l-6.344-6.344a1 1 0 0 1 0-1.414Z" fill="currentColor" />
              <path d="M10 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14Zm-9 7a9 9 0 1 1 18 0 9 9 0 0 1-18 0Z" fill="currentColor" />
            </svg>
          </button>
        </nav>
        {drawerOpen && <div className="blog-post__drawer-backdrop" onClick={() => setDrawerOpen(false)} />}
      {searchOpen && (
        <div className="blog-post__search-backdrop" onClick={() => setSearchOpen(false)}>
          <div className="blog-post__search-modal" onClick={e => e.stopPropagation()}>
            <div className="blog-post__search-icon" aria-hidden="true">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" height="16" width="16">
                <path d="M23.38,21.62l-6.53-6.53a9.15,9.15,0,0,0,1.9-5.59,9.27,9.27,0,1,0-3.66,7.36l6.53,6.53a1.26,1.26,0,0,0,1.76,0A1.25,1.25,0,0,0,23.38,21.62ZM2.75,9.5A6.75,6.75,0,1,1,9.5,16.25,6.76,6.76,0,0,1,2.75,9.5Z" fill="currentColor" />
              </svg>
            </div>
            <input
              className="blog-post__search-input"
              placeholder="Search posts, tags and authors"
              autoFocus
            />
            <button type="button" className="blog-post__search-cancel" onClick={() => setSearchOpen(false)}>Cancel</button>
          </div>
        </div>
      )}
      </header>

      <div className="blog-post__hero">
        <div className="blog-post__hero-media">
          <img src={post.heroImage} alt={post.title} loading="lazy" />
        </div>
        <div className="blog-post__hero-title">
          <h1>{post.title}</h1>
        </div>
      </div>

      <div className="blog-post__body">
        <div className="blog-post__main">
          <article className="blog-post__article" dangerouslySetInnerHTML={{ __html: post.bodyHtml }} />
          <hr className="blog-post__sep" />
          <div className="blog-post__share-row">
            <div className="blog-post__post-tags">
              <a href="/blog/tag/sex-worker-resources/" onClick={nav('/blog')}>Worker Resources</a>
            </div>
            <ul className="blog-post__share-icons">
              <li><a className="blog-post__share-icon blog-post__share-icon--twitter" href={`https://twitter.com/share?text=${encodeURIComponent(post.title)}&url=${encodeURIComponent(`https://tryst.link/blog/${slug}/`)}`} target="_blank" rel="noreferrer" aria-label="Share on Twitter" title="Share on Twitter">
                <svg viewBox="0 0 50 50" width="20" height="20" aria-hidden="true"><path d="M39.2 16.8c-1.1.5-2.2.8-3.5 1 1.2-.8 2.2-1.9 2.7-3.3-1.2.7-2.5 1.2-3.8 1.5-1.1-1.2-2.7-1.9-4.4-1.9-3.3 0-6.1 2.7-6.1 6.1 0 .5.1.9.2 1.4-5-.2-9.5-2.7-12.5-6.3-.5.7-.8 1.7-.8 2.8 0 2.1 1.1 4 2.7 5-1 0-1.9-.3-2.7-.8v.1c0 2.9 2.1 5.4 4.9 5.9-.5.1-1 .2-1.6.2-.4 0-.8 0-1.1-.1.8 2.4 3 4.2 5.7 4.2-2.1 1.6-4.7 2.6-7.5 2.6-.5 0-1 0-1.4-.1 2.4 1.9 5.6 2.9 9 2.9 11.1 0 17.2-9.2 17.2-17.2V20c1.2-.9 2.2-1.9 3-3.2z" fill="currentColor"/></svg>
              </a></li>
              <li><a className="blog-post__share-icon blog-post__share-icon--facebook" href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(`https://tryst.link/blog/${slug}/`)}`} target="_blank" rel="noreferrer" aria-label="Share on Facebook" title="Share on Facebook">
                <svg viewBox="0 0 50 50" width="20" height="20" aria-hidden="true"><path d="M26 20v-3c0-1.3.3-2 2.4-2H31v-5h-4c-5 0-7 3.3-7 7v3h-4v5h4v15h6V25h4.4l.6-5h-5z" fill="currentColor"/></svg>
              </a></li>
              <li><a className="blog-post__share-icon blog-post__share-icon--linkedin" href={`https://www.linkedin.com/shareArticle?mini=true&url=${encodeURIComponent(`https://tryst.link/blog/${slug}/`)}&title=${encodeURIComponent(post.title)}`} target="_blank" rel="noreferrer" aria-label="Share on LinkedIn" title="Share on LinkedIn">
                <svg viewBox="0 0 50 50" width="20" height="20" aria-hidden="true"><path d="M36.1 12H13.9c-1.1 0-1.9.8-1.9 1.9v22.2c0 1 .9 1.9 1.9 1.9h22.2c1.1 0 1.9-.8 1.9-1.9V13.9c0-1.1-.9-1.9-1.9-1.9zM20 34h-4V22h4v12zm-2-13.6c-1.3 0-2.4-1.1-2.4-2.4 0-1.3 1.1-2.4 2.4-2.4 1.3 0 2.4 1.1 2.4 2.4 0 1.3-1.1 2.4-2.4 2.4zM34 34h-4v-6c0-1.6-.4-3.2-2-3.2s-2 1.6-2 3.2v6h-4V22h4v1.4h.2c.5-1 1.8-1.8 3.3-1.8 3.7 0 4.5 2.4 4.5 5.4v7z" fill="currentColor"/></svg>
              </a></li>
              <li><a className="blog-post__share-icon blog-post__share-icon--pinterest" href={`http://pinterest.com/pin/create/button/?url=${encodeURIComponent(`https://tryst.link/blog/${slug}/`)}&media=${encodeURIComponent(post.heroImage)}&description=${encodeURIComponent(post.title)}`} target="_blank" rel="noreferrer" aria-label="Share on Pinterest" title="Share on Pinterest">
                <svg viewBox="0 0 50 50" width="20" height="20" aria-hidden="true"><path d="M25 10c-8.3 0-15 6.7-15 15 0 6.4 4 11.8 9.5 14-.1-1.2-.2-3 .1-4.3.3-1.2 1.8-7.5 1.8-7.5s-.4-.9-.4-2.2c0-2.1 1.2-3.6 2.7-3.6 1.3 0 1.9 1 1.9 2.1 0 1.3-.8 3.2-1.2 5-.4 1.5.7 2.7 2.2 2.7 2.7 0 4.7-2.8 4.7-6.9 0-3.6-2.6-6.1-6.3-6.1-4.3 0-6.8 3.2-6.8 6.5 0 1.3.5 2.7 1.1 3.4.1.1.1.3.1.4-.1.5-.4 1.5-.4 1.7-.1.3-.2.3-.5.2-1.9-.9-3-3.6-3-5.8 0-4.7 3.4-9.1 9.9-9.1 5.2 0 9.2 3.7 9.2 8.7 0 5.2-3.3 9.3-7.8 9.3-1.5 0-2.9-.8-3.4-1.7 0 0-.8 2.9-.9 3.6-.3 1.3-1.3 2.9-1.9 3.9 1.4.5 2.9.7 4.4.7 8.3 0 15-6.7 15-15s-6.7-15-15-15z" fill="currentColor"/></svg>
              </a></li>
              <li><a className="blog-post__share-icon blog-post__share-icon--email" href={`mailto:?subject=${encodeURIComponent(post.title)}&body=${encodeURIComponent(`https://tryst.link/blog/${slug}/`)}`} aria-label="Share via Email" title="Share via Email">
                <svg viewBox="0 0 50 50" width="20" height="20" aria-hidden="true"><path d="M31.796 24.244l9.97 9.97-1.415 1.414-9.97-9.97z" fill="currentColor"/><path d="M18.278 24.287l1.414 1.414-9.9 9.9-1.414-1.41z" fill="currentColor"/><path d="M25 29.9c-1.5 0-3.1-.6-4.2-1.8L8.3 15.7l1.4-1.4 12.5 12.5c1.6 1.6 4.1 1.6 5.7 0l12.5-12.5 1.4 1.4-12.6 12.5c-1.1 1.1-2.7 1.7-4.2 1.7z" fill="currentColor"/><path d="M39 38H11c-1.7 0-3-1.3-3-3V15c0-1.7 1.3-3 3-3h28c1.7 0 3 1.3 3 3v20c0 1.7-1.3 3-3 3zM11 14c-.6 0-1 .4-1 1v20c0 .6.4 1 1 1h28c.6 0 1-.4 1-1V15c0-.6-.4-1-1-1H11z" fill="currentColor"/></svg>
              </a></li>
              <li><button type="button" className="blog-post__share-icon blog-post__share-icon--clipboard" aria-label="Copy link" title="Copy link" onClick={() => { void navigator.clipboard?.writeText(`https://tryst.link/blog/${slug}/`) }}>
                <svg viewBox="0 0 50 50" width="20" height="20" aria-hidden="true"><path d="M24 30.2c0 .2.1.5.1.8 0 1.4-.5 2.6-1.5 3.6l-2 2c-1 1-2.2 1.5-3.6 1.5-2.8 0-5.1-2.3-5.1-5.1 0-1.4.5-2.6 1.5-3.6l2-2c1-1 2.2-1.5 3.6-1.5.3 0 .5 0 .8.1l1.5-1.5c-.7-.3-1.5-.4-2.3-.4-1.9 0-3.6.7-4.9 2l-2 2c-1.3 1.3-2 3-2 4.9 0 3.8 3.1 6.9 6.9 6.9 1.9 0 3.6-.7 4.9-2l2-2c1.3-1.3 2-3 2-4.9 0-.8-.1-1.6-.4-2.3L24 30.2z" fill="currentColor"/><path d="M33 10.1c-1.9 0-3.6.7-4.9 2l-2 2c-1.3 1.3-2 3-2 4.9 0 .8.1 1.6.4 2.3l1.5-1.5c0-.2-.1-.5-.1-.8 0-1.4.5-2.6 1.5-3.6l2-2c1-1 2.2-1.5 3.6-1.5 2.8 0 5.1 2.3 5.1 5.1 0 1.4-.5 2.6-1.5 3.6l-2 2c-1 1-2.2 1.5-3.6 1.5-.3 0-.5 0-.8-.1l-1.5 1.5c.7.3 1.5.4 2.3.4 1.9 0 3.6-.7 4.9-2l2-2c1.3-1.3 2-3 2-4.9 0-3.8-3.1-6.9-6.9-6.9z" fill="currentColor"/><path d="M20 31c-.3 0-.5-.1-.7-.3-.4-.4-.4-1 0-1.4l10-10c.4-.4 1-.4 1.4 0s.4 1 0 1.4l-10 10c-.2.2-.4.3-.7.3z" fill="currentColor"/></svg>
              </button></li>
            </ul>
          </div>
          <hr className="blog-post__sep" />
        </div>
        <aside className="blog-post__sidebar">
          <div className="blog-post__widget blog-post__widget--author">
            <a href="/blog" className="blog-post__widget-avatar" onClick={nav('/blog')} aria-hidden="true" tabIndex={-1}>
              <img src="https://tryst-blog-assets.a4cdn.org/2021/07/IMG_6475.jpeg" alt="Tryst Team" width={88} height={88} />
            </a>
            <h3 className="blog-post__widget-author-name">
              <a href="/blog" onClick={nav('/blog')}>Tryst Team</a>
            </h3>
            <p className="blog-post__widget-author-bio">The team that brings you Tryst!</p>
          </div>

          <div className="blog-post__widget">
            <h3 className="blog-post__widget-title">Recent Posts</h3>
            <ol className="blog-post__teasers">
              {[
                { href: '/blog/a-tryst-with-chicago-domme-alice/', title: 'A Tryst With Chicago Domme Alice', date: '18.Dec.2026', img: 'https://tryst-blog-assets.a4cdn.org/2026/11/alice-1.png' },
                { href: '/blog/d17-where-to-go-to-call-out-violence-against-sex-workers-together/', title: 'D17: Where to Go to Call Out Violence Against Sex Workers, Together', date: '14.Dec.2026', img: 'https://tryst-blog-assets.a4cdn.org/2026/12/D17_2024.png' },
                { href: '/blog/survival-sex-work-and-choice/', title: 'Survival, Sex Work, and Choice', date: '10.Dec.2026', img: 'https://tryst-blog-assets.a4cdn.org/2026/11/Copy-of-Survival--Sex-Work-and-Choice.jpeg' },
                { href: '/blog/how-sex-work-changed-the-way-i-think-about-love-and-relationships/', title: 'How Sex Work Changed the Way I Think About Love and Relationships', date: '02.Dec.2026', img: 'https://tryst-blog-assets.a4cdn.org/2026/09/How_Sex_Work_Changed_the_Way_I_Think_about_Love_and_Relationships.JPG' },
                { href: '/blog/a-tryst-with-new-york-domme-dahlia-damoiselle/', title: 'A Tryst With New York Domme Dahlia Damoiselle', date: '27.Nov.2026', img: 'https://tryst-blog-assets.a4cdn.org/2026/11/A-Tryst-With-New-York-BDSM-Practitioner-Dahlia-Damoiselle.png' },
              ].map(t => (
                <li key={t.href} className="blog-post__teaser">
                  <a href={t.href} onClick={nav(t.href)} className="blog-post__teaser-link">
                    <div className="blog-post__teaser-content">
                      <h4 className="blog-post__teaser-title">{t.title}</h4>
                      <time className="blog-post__teaser-date">{t.date}</time>
                    </div>
                    <div className="blog-post__teaser-media">
                      <img src={t.img} alt="" width={64} height={48} loading="lazy" />
                    </div>
                  </a>
                </li>
              ))}
            </ol>
          </div>

          <div className="blog-post__widget">
            <h3 className="blog-post__widget-title">Tags</h3>
            <div className="blog-post__widget-tags">
              {[
                ['a-tryst-about-town', 'A Tryst About Town'],
                ['a-tryst-with', 'A Tryst With...'],
                ['advocacy', 'Advocacy'],
                ['allyship-resources', 'Allyship Resources'],
                ['articles', 'Articles'],
                ['ask-ada', 'Ask Ada'],
                ['ask-andre', 'Ask Andre'],
                ['bdsm', 'BDSM'],
                ['bipoc', 'BIPOC'],
                ['black-liberation', 'Black Liberation'],
                ['client-resources', 'Client Resources'],
                ['community-updates', 'Community Updates'],
                ['culture', 'Culture'],
                ['disability', 'Disability'],
                ['discrimination', 'Discrimination'],
                ['editors-note', 'Editors Note'],
                ['escort-etiquette', 'Escort Etiquette'],
                ['events', 'Events'],
                ['feminism', 'Feminism'],
                ['fiction', 'Fiction'],
                ['gender', 'Gender'],
                ['good-client-guide', 'Good Client Guide'],
                ['history', 'History'],
                ['hobby-whores', 'Hobby Whores'],
                ['hoes-odes', "Hoe's Odes"],
                ['interviews', 'Interviews'],
                ['labour-rights', 'Labour Rights'],
                ['lgbtqia', 'LGBTQIA+'],
                ['migration', 'Migration'],
                ['news', 'News'],
                ['old-pros', 'Old Pros'],
                ['opinion', 'Opinion'],
                ['parenthood', 'Parenthood'],
                ['personal-essay', 'Personal Essay'],
                ['poetry', 'Poetry'],
                ['politics', 'Politics'],
                ['porn', 'Porn'],
                ['recipes', 'Recipes'],
                ['relationships', 'Relationships'],
                ['reviews', 'Reviews'],
                ['scarlet-letters', 'Scarlet Letters'],
                ['series', 'Series'],
                ['sex-ed', 'Sex Ed'],
                ['sex-education', 'Sex Education'],
                ['sex-industry-book-club', 'Sex Industry Book Club'],
                ['sex-work-in-the-city', 'Sex Work In The City'],
                ['sex-worker-saturday', 'Sex Worker Saturday'],
                ['site-updates', 'Site Updates'],
                ['sluts-for-security', 'Sluts for Security'],
                ['tech', 'Tech'],
                ['the-bottom-line', 'The Bottom Line'],
                ['the-moment-i-knew', 'The Moment I Knew'],
                ['trans', 'Trans'],
                ['whore-and-tell', 'Whore and Tell'],
                ['sex-worker-resources', 'Worker Resources'],
              ].map(([slug, label]) => (
                <a key={slug} href={`/blog/tag/${slug}/`} onClick={nav('/blog')}>{label}</a>
              ))}
            </div>
          </div>
        </aside>
      </div>

      <section className="blog-post__related">
        <h3 className="blog-post__related-title">You Might Be Interested In</h3>
        <div className="blog-post__related-grid">
          {[
            { href: '/blog/sex-work-grifters-and-escort-courses/', title: 'Sex Work Grifters and Escort Courses', date: '16.Oct.2026', author: 'Misty Wren', tag: 'Articles', tagSlug: 'articles', img: 'https://tryst-blog-assets.a4cdn.org/2026/09/Sex_Work_Grifters_And_Escort_Courses.png' },
            { href: '/blog/handle-ya-biz-what-sex-work-taught-me-about-running-a-business/', title: 'Handle Ya Biz: What Sex Work Taught Me About Running a Business', date: '06.Oct.2026', author: 'Gdx. Mona Notte', tag: 'Articles', tagSlug: 'articles', img: 'https://tryst-blog-assets.a4cdn.org/2026/09/Handle_Ya_Biz-1.png' },
            { href: '/blog/sex-work-in-economic-downturns/', title: 'Sex Work in Economic Downturns', date: '27.Aug.2026', author: 'Misty Wren', tag: 'Articles', tagSlug: 'articles', img: 'https://tryst-blog-assets.a4cdn.org/2026/08/Sex_Work_In_Economic_Downturns.png' },
          ].map(card => (
            <article key={card.href} className="blog-post__related-card">
              <a href={card.href} className="blog-post__related-media" onClick={nav(card.href)} aria-hidden="true" tabIndex={-1}>
                <img src={card.img} alt="" loading="lazy" />
              </a>
              <div className="blog-post__related-content">
                <div className="blog-post__related-tag">
                  <a href={`/blog/tag/${card.tagSlug}/`} onClick={nav('/blog')}>{card.tag}</a>
                </div>
                <h3 className="blog-post__related-cardtitle">
                  <a href={card.href} onClick={nav(card.href)}>{card.title}</a>
                </h3>
                <div className="blog-post__related-meta">
                  <time>{card.date}</time>
                  <span className="blog-post__related-author">/ <a href="/blog" onClick={nav('/blog')}>{card.author}</a></span>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <footer className="blog-post__footer">
        <div className="blog-post__footer-tags">
          <p className="blog-post__footer-heading">Tags</p>
          <ul>
            {[
              ['a-tryst-about-town', 'A Tryst About Town'],
              ['a-tryst-with', 'A Tryst With...'],
              ['advocacy', 'Advocacy'],
              ['allyship-resources', 'Allyship Resources'],
              ['articles', 'Articles'],
              ['ask-ada', 'Ask Ada'],
              ['ask-andre', 'Ask Andre'],
              ['bdsm', 'BDSM'],
              ['bipoc', 'BIPOC'],
              ['black-liberation', 'Black Liberation'],
              ['client-resources', 'Client Resources'],
              ['community-updates', 'Community Updates'],
              ['culture', 'Culture'],
              ['disability', 'Disability'],
              ['discrimination', 'Discrimination'],
              ['editors-note', 'Editors Note'],
              ['escort-etiquette', 'Escort Etiquette'],
              ['events', 'Events'],
              ['feminism', 'Feminism'],
              ['fiction', 'Fiction'],
              ['gender', 'Gender'],
              ['good-client-guide', 'Good Client Guide'],
              ['history', 'History'],
              ['hobby-whores', 'Hobby Whores'],
              ['hoes-odes', "Hoe's Odes"],
              ['interviews', 'Interviews'],
              ['labour-rights', 'Labour Rights'],
              ['lgbtqia', 'LGBTQIA+'],
              ['migration', 'Migration'],
              ['news', 'News'],
              ['old-pros', 'Old Pros'],
              ['opinion', 'Opinion'],
              ['parenthood', 'Parenthood'],
              ['personal-essay', 'Personal Essay'],
              ['poetry', 'Poetry'],
              ['politics', 'Politics'],
              ['porn', 'Porn'],
              ['recipes', 'Recipes'],
              ['relationships', 'Relationships'],
              ['reviews', 'Reviews'],
              ['scarlet-letters', 'Scarlet Letters'],
              ['series', 'Series'],
              ['sex-ed', 'Sex Ed'],
              ['sex-education', 'Sex Education'],
              ['sex-industry-book-club', 'Sex Industry Book Club'],
              ['sex-work-in-the-city', 'Sex Work In The City'],
              ['sex-worker-saturday', 'Sex Worker Saturday'],
              ['site-updates', 'Site Updates'],
              ['sluts-for-security', 'Sluts for Security'],
              ['tech', 'Tech'],
              ['the-bottom-line', 'The Bottom Line'],
              ['the-moment-i-knew', 'The Moment I Knew'],
              ['trans', 'Trans'],
              ['whore-and-tell', 'Whore and Tell'],
              ['sex-worker-resources', 'Worker Resources'],
            ].map(([slug, label]) => (
              <li key={slug}><a href={`/blog/tag/${slug}/`} onClick={nav('/blog')}>{label}</a></li>
            ))}
          </ul>
        </div>

        <div className="blog-post__footer-bottom">
          <div className="blog-post__footer-copy">
            © 2026 Tryst.link Blog – Published with{' '}
            <a href="https://ghost.org" target="_blank" rel="noreferrer">Ghost</a> &{' '}
            <a href="https://aspirethemes.com/themes/nubia" target="_blank" rel="noreferrer">Nubia</a>
          </div>
          <ul className="blog-post__footer-social">
            <li>
              <a href="https://x.com/wearetryst" aria-label="Twitter" target="_blank" rel="noreferrer">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 50 50" width="25" height="25" fill="currentColor" aria-hidden="true">
                  <path d="M39.2 16.8c-1.1.5-2.2.8-3.5 1 1.2-.8 2.2-1.9 2.7-3.3-1.2.7-2.5 1.2-3.8 1.5-1.1-1.2-2.7-1.9-4.4-1.9-3.3 0-6.1 2.7-6.1 6.1 0 .5.1.9.2 1.4-5-.2-9.5-2.7-12.5-6.3-.5.7-.8 1.7-.8 2.8 0 2.1 1.1 4 2.7 5-1 0-1.9-.3-2.7-.8v.1c0 2.9 2.1 5.4 4.9 5.9-.5.1-1 .2-1.6.2-.4 0-.8 0-1.1-.1.8 2.4 3 4.2 5.7 4.2-2.1 1.6-4.7 2.6-7.5 2.6-.5 0-1 0-1.4-.1 2.4 1.9 5.6 2.9 9 2.9 11.1 0 17.2-9.2 17.2-17.2V20c1.2-.9 2.2-1.9 3-3.2z" />
                </svg>
              </a>
            </li>
          </ul>
        </div>
      </footer>
    </section>
  )
}

function MembershipsPage() {
  const [currency, setCurrency] = useState<keyof typeof CURRENCY_RATES>('USD')
  const convert = (eur: number) => {
    const { label, rate } = CURRENCY_RATES[currency]
    const amount = (eur * rate).toFixed(2)
    const perDay = ((eur * rate) / 30).toFixed(2)
    return `~${label}${amount} (~$${perDay}/day)*`
  }
  // Font Awesome inline icons used by tryst.link's memberships page
  const Ico = ({ vb, d, color = 'var(--bs-gray-700)' }: { vb: string; d: string; color?: string }) => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox={vb} fill="currentColor" aria-hidden="true" style={{ color, verticalAlign: '-0.125em', marginRight: '.4rem', height: '0.9em', width: 'auto' }}>
      <path d={d} />
    </svg>
  )
  const ICON = {
    check: { vb: '0 0 448 512', d: 'M438.6 105.4c12.5 12.5 12.5 32.8 0 45.3l-256 256c-12.5 12.5-32.8 12.5-45.3 0l-128-128c-12.5-12.5-12.5-32.8 0-45.3s32.8-12.5 45.3 0L160 338.7 393.4 105.4c12.5-12.5 32.8-12.5 45.3 0z' },
    cross: { vb: '0 0 384 512', d: 'M342.6 150.6c12.5-12.5 12.5-32.8 0-45.3s-32.8-12.5-45.3 0L192 210.7 86.6 105.4c-12.5-12.5-32.8-12.5-45.3 0s-12.5 32.8 0 45.3L146.7 256 41.4 361.4c-12.5 12.5-12.5 32.8 0 45.3s32.8 12.5 45.3 0L192 301.3 297.4 406.6c12.5 12.5 32.8 12.5 45.3 0s12.5-32.8 0-45.3L237.3 256 342.6 150.6z' },
    search: { vb: '0 0 512 512', d: 'M416 208c0 45.9-14.9 88.3-40 122.7L502.6 457.4c12.5 12.5 12.5 32.8 0 45.3s-32.8 12.5-45.3 0L330.7 376c-34.4 25.2-76.8 40-122.7 40C93.1 416 0 322.9 0 208S93.1 0 208 0S416 93.1 416 208zM208 352a144 144 0 1 0 0-288 144 144 0 1 0 0 288z' },
    home: { vb: '0 0 576 512', d: 'M575.8 255.5c0 18-15 32.1-32 32.1l-32 0 .7 160.2c0 2.7-.2 5.4-.5 8.1l0 16.2c0 22.1-17.9 40-40 40l-16 0c-1.1 0-2.2 0-3.3-.1c-1.4 .1-2.8 .1-4.2 .1L416 512l-24 0c-22.1 0-40-17.9-40-40l0-24 0-64c0-17.7-14.3-32-32-32l-64 0c-17.7 0-32 14.3-32 32l0 64 0 24c0 22.1-17.9 40-40 40l-24 0-31.9 0c-1.5 0-3-.1-4.5-.2c-1.2 .1-2.4 .2-3.6 .2l-16 0c-22.1 0-40-17.9-40-40l0-112c0-.9 0-1.9 .1-2.8l0-69.7-32 0c-18 0-32-14-32-32.1c0-9 3-17 10-24L266.4 8c7-7 15-8 22-8s15 2 21 7L564.8 231.5c8 7 12 15 11 24z' },
    photo: { vb: '0 0 576 512', d: 'M160 32c-35.3 0-64 28.7-64 64l0 224c0 35.3 28.7 64 64 64l352 0c35.3 0 64-28.7 64-64l0-224c0-35.3-28.7-64-64-64L160 32zM396 138.7l96 144c4.9 7.4 5.4 16.8 1.2 24.6S480.9 320 472 320l-144 0-48 0-80 0c-9.2 0-17.6-5.3-21.6-13.6s-2.9-18.2 2.9-25.4l64-80c4.6-5.7 11.4-9 18.7-9s14.2 3.3 18.7 9l17.3 21.6 56-84C360.5 132 368 128 376 128s15.5 4 20 10.7zM192 128a32 32 0 1 1 64 0 32 32 0 1 1 -64 0zM48 120c0-13.3-10.7-24-24-24S0 106.7 0 120L0 344c0 75.1 60.9 136 136 136l320 0c13.3 0 24-10.7 24-24s-10.7-24-24-24l-320 0c-48.6 0-88-39.4-88-88l0-224z' },
    tour: { vb: '0 0 576 512', d: 'M482.3 192c34.2 0 93.7 29 93.7 64c0 36-59.5 64-93.7 64l-116.6 0L265.2 495.9c-5.7 10-16.3 16.1-27.8 16.1l-56.2 0c-10.6 0-18.3-10.2-15.4-20.4l49-171.6L112 320 68.8 377.6c-3 4-7.8 6.4-12.8 6.4l-42 0c-7.8 0-14-6.3-14-14c0-1.3 .2-2.6 .5-3.9L32 256 .5 145.9c-.4-1.3-.5-2.6-.5-3.9c0-7.8 6.3-14 14-14l42 0c5 0 9.8 2.4 12.8 6.4L112 192l102.9 0-49-171.6C162.9 10.2 170.6 0 181.2 0l56.2 0c11.5 0 22.1 6.2 27.8 16.1L365.7 192l116.6 0z' },
    chat: { vb: '0 0 640 512', d: 'M208 352c114.9 0 208-78.8 208-176S322.9 0 208 0S0 78.8 0 176c0 38.6 14.7 74.3 39.6 103.4c-3.5 9.4-8.7 17.7-14.2 24.7c-4.8 6.2-9.7 11-13.3 14.3c-1.8 1.6-3.3 2.9-4.3 3.7c-.5 .4-.9 .7-1.1 .8l-.2 .2C1 327.2-1.4 334.4 .8 340.9S9.1 352 16 352c21.8 0 43.8-5.6 62.1-12.5c9.2-3.5 17.8-7.4 25.2-11.4C134.1 343.3 169.8 352 208 352zM448 176c0 112.3-99.1 196.9-216.5 207C255.8 457.4 336.4 512 432 512c38.2 0 73.9-8.7 104.7-23.9c7.5 4 16 7.9 25.2 11.4c18.3 6.9 40.3 12.5 62.1 12.5c6.9 0 13.1-4.5 15.2-11.1c2.1-6.6-.2-13.8-5.8-17.9l-.2-.2c-.2-.2-.6-.4-1.1-.8c-1-.8-2.5-2-4.3-3.7c-3.6-3.3-8.5-8.1-13.3-14.3c-5.5-7-10.7-15.4-14.2-24.7c24.9-29 39.6-64.7 39.6-103.4c0-92.8-84.9-168.9-192.6-175.5c.4 5.1 .6 10.3 .6 15.5z' },
    help: { vb: '0 0 512 512', d: 'M256 512A256 256 0 1 0 256 0a256 256 0 1 0 0 512zM169.8 165.3c7.9-22.3 29.1-37.3 52.8-37.3l58.3 0c34.9 0 63.1 28.3 63.1 63.1c0 22.6-12.1 43.5-31.7 54.8L280 264.4c-.2 13-10.9 23.6-24 23.6c-13.3 0-24-10.7-24-24l0-13.5c0-8.6 4.6-16.5 12.1-20.8l44.3-25.4c4.7-2.7 7.6-7.7 7.6-13.1c0-8.4-6.8-15.1-15.1-15.1l-58.3 0c-3.4 0-6.4 2.1-7.5 5.3l-.4 1.2c-4.4 12.5-18.2 19-30.6 14.6s-19-18.2-14.6-30.6l.4-1.2zM224 352a32 32 0 1 1 64 0 32 32 0 1 1 -64 0z' },
    edit: { vb: '0 0 576 512', d: 'M64 0C28.7 0 0 28.7 0 64L0 448c0 35.3 28.7 64 64 64l256 0c35.3 0 64-28.7 64-64l0-19.3c-2.7 1.1-5.4 2-8.2 2.7l-60.1 15c-3 .7-6 1.2-9 1.4c-.9 .1-1.8 .2-2.7 .2l-64 0c-6.1 0-11.6-3.4-14.3-8.8l-8.8-17.7c-1.7-3.4-5.1-5.5-8.8-5.5s-7.2 2.1-8.8 5.5l-8.8 17.7c-2.9 5.9-9.2 9.4-15.7 8.8s-12.1-5.1-13.9-11.3L144 381l-9.8 32.8c-6.1 20.3-24.8 34.2-46 34.2L80 448c-8.8 0-16-7.2-16-16s7.2-16 16-16l8.2 0c7.1 0 13.3-4.6 15.3-11.4l14.9-49.5c3.4-11.3 13.8-19.1 25.6-19.1s22.2 7.8 25.6 19.1l11.6 38.6c7.4-6.2 16.8-9.7 26.8-9.7c15.9 0 30.4 9 37.5 23.2l4.4 8.8 8.9 0c-3.1-8.8-3.7-18.4-1.4-27.8l15-60.1c2.8-11.3 8.6-21.5 16.8-29.7L384 203.6l0-43.6-128 0c-17.7 0-32-14.3-32-32L224 0 64 0zM256 0l0 128 128 0L256 0zM549.8 139.7c-15.6-15.6-40.9-15.6-56.6 0l-29.4 29.4 71 71 29.4-29.4c15.6-15.6 15.6-40.9 0-56.6l-14.4-14.4zM311.9 321c-4.1 4.1-7 9.2-8.4 14.9l-15 60.1c-1.4 5.5 .2 11.2 4.2 15.2s9.7 5.6 15.2 4.2l60.1-15c5.6-1.4 10.8-4.3 14.9-8.4L512.1 262.7l-71-71L311.9 321z' },
    arrow: { vb: '0 0 320 512', d: 'M278.6 233.4c12.5 12.5 12.5 32.8 0 45.3l-160 160c-12.5 12.5-32.8 12.5-45.3 0s-12.5-32.8 0-45.3L210.7 256 73.4 118.6c-12.5-12.5-12.5-32.8 0-45.3s32.8-12.5 45.3 0l160 160z' },
  } as const
  const feature = (included: boolean, label: string) => (
    <p className="memberships__feature">
      <Ico {...(included ? ICON.check : ICON.cross)} color={included ? '#8cd867' : '#d7282f'} />
      <span>{label}</span>
    </p>
  )

  return (
    <section className="memberships">
      <div className="memberships__hero">
        <div className="wrap-1320"><h1>Memberships</h1></div>
      </div>

      {/* Free trial + Lite card */}
      <div className="memberships__intro wrap-1320">
        <div className="memberships__intro-grid">
          <div className="memberships__trial">
            <div className="memberships__trial-char" aria-hidden="true">
              <img src="https://discovery.tryst.a4cdn.org/packs/static/images/characters/marsha-baa5537eb91da07bccfe.svg" alt="" />
            </div>
            <div className="memberships__trial-body">
              <h3>Free trial</h3>
              <p>
                <a className="btn-red memberships__trial-cta" href="/sign_up">
                  Sign up<Ico {...ICON.arrow} color="#fff" />
                </a>
                All new Tryst profiles receive a <strong>one month free trial of our Standard plan</strong> starting from the date of approval, no payment details required.
              </p>
            </div>
          </div>
          <div className="memberships__lite">
            <div className="memberships__lite-head">
              <h3>Lite <span>(Free)</span></h3>
              <p>All members can maintain a listing on Tryst.link for free. Only upgrade when you want to with our no-contract membership options.</p>
            </div>
            <div className="memberships__lite-features">
              <div><Ico {...ICON.photo} /><strong>8</strong> photos</div>
              <div><Ico {...ICON.search} /><strong>Low</strong> search priority</div>
              <div>{feature(true, 'Profile analytics')}</div>
              <div>{feature(true, 'Hide profile any time')}</div>
              <div><Ico {...ICON.chat} /><strong>Limited</strong> messaging</div>
              <div><Ico {...ICON.help} /><strong>Low priority</strong> Support</div>
              <div><span>Available now</span> <strong>once per day</strong></div>
              <div>Automatically hidden after <strong>90 days of inactivity</strong></div>
            </div>
          </div>
        </div>
      </div>

      {/* Currency toggle */}
      <div className="wrap-1320 memberships__currency-row">
        <span>Show in:</span>
        {Object.entries(CURRENCY_RATES).map(([key, { label }]) => (
          <button
            key={key}
            type="button"
            className={`memberships__currency-btn${currency === key ? ' is-active' : ''}`}
            onClick={() => setCurrency(key as keyof typeof CURRENCY_RATES)}
          >
            {label}
          </button>
        ))}
      </div>

      {/* 4 tier cards */}
      <div className="wrap-1320 memberships__tiers">
        {MEMBERSHIP_TIERS.map(tier => (
          <div className={`memberships__tier${tier.trial ? ' memberships__tier--featured' : ''}`} key={tier.name}>
            <div className="memberships__tier-card">
              {tier.trial && <div className="memberships__trial-badge">30-day free trial</div>}
              <h3>{tier.name}</h3>
              <p className="memberships__tier-price"><span>€{tier.priceEur}</span><span className="memberships__tier-month">/month</span></p>
              <p className="memberships__tier-forex">{convert(tier.priceEur)}</p>
              <div className="memberships__tier-features">
                <p><Ico {...ICON.search} /><strong>{tier.priority}</strong> search priority</p>
                <p><Ico {...ICON.home} /><strong>{tier.homeBases}</strong> home base{tier.homeBases > 1 ? 's' : ''}</p>
                <p><Ico {...ICON.photo} /><strong>{tier.photos}</strong> photos</p>
                <p><Ico {...ICON.tour} /><strong>{tier.tours}</strong> searchable tour{tier.tours > 1 ? 's' : ''}</p>
              </div>
            </div>
            <div className="memberships__tier-extra">
              <p><Ico {...ICON.edit} /><strong>No contract!</strong></p>
              {feature(true, 'Profile analytics')}
              {feature(true, 'Detailed analytics')}
              {feature(tier.photoAnalytics, 'Photo analytics')}
              {feature(true, 'Hide profile any time')}
              {feature(true, 'Available now')}
              {feature(true, 'Messaging')}
              {feature(true, 'Support')}
            </div>
          </div>
        ))}
        <p className="memberships__forex-disclaimer">*Currency conversions are estimates only and do not include payment network fees. Please check for current rates when purchasing.</p>
      </div>

      {/* All packages include */}
      <div className="memberships__all-include">
        <div className="wrap-1320">
          <h2>All packages include</h2>
          <div className="memberships__all-include-row">
            <h3>Customisable thumbnails and header images</h3>
            <p>Tryst members have the ability to choose which images are used as their thumbnail and header images. This doesn't stop at one image either. Our thumbnails and headers have been constructed to allow for multiple images to be selected and rotated as people visit the site. If your plan includes photo analytics, you can even see which images perform best!</p>
          </div>
          <div className="memberships__all-include-row memberships__all-include-row--with-img">
            <img src="https://discovery.tryst.a4cdn.org/packs/static/images/support-cc501b193a77ed68a533.png" alt="Tryst support centre" loading="lazy" />
            <div>
              <h3>Support from real people</h3>
              <p>We want using Tryst to be as smooth an experience as possible. Our small team, based in Australia and New Zealand, are around for any issues or questions. If you can't get something working or have feedback about a feature, we want to hear from you.</p>
            </div>
          </div>
        </div>
      </div>

      {/* FAQ */}
      <div className="memberships__faq">
        <div className="wrap-1320">
          <h2>Frequently asked questions</h2>
          <div className="memberships__faq-grid">
            {[
              { q: 'What payment methods do you accept?', a: 'We accept many major credit cards (excluding prepaid/gift cards) and Bitcoin globally. For an up-to-date list, check the link below.', link: 'Accepted payment types', href: 'https://help.tryst.link/en-gb/22/87' },
              { q: 'What happens when my free trial ends?', a: 'Your profile will still be online, but you will be on the Lite plan. You can always upgrade at any time by purchasing TLC and selecting your desired plan from your dashboard.', link: 'How to purchase TLC', href: 'https://help.tryst.link/en-gb/22/86' },
              { q: 'How do I change or cancel my subscription?', a: 'You can upgrade, downgrade, or cancel your subscription any time from the profile dashboard.', link: 'Managing your subscription', href: 'https://help.tryst.link/en-gb/22/86' },
              { q: 'What is a searchable tour?', a: 'Your profile will appear in searches in your tour locations, starting 30 days ahead of the tour start date.', link: 'Managing your tours', href: 'https://help.tryst.link/en-gb/23/106' },
            ].map(item => (
              <div className="memberships__faq-card" key={item.q}>
                <p><strong>{item.q}</strong></p>
                <p>{item.a}</p>
                <p><a href={item.href} target="_blank" rel="noreferrer"><strong>{item.link}</strong></a></p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Exotic Cancer artwork */}
      <div className="memberships__artwork">
        <img src="https://discovery.tryst.a4cdn.org/packs/static/images/tryst-exoticcancer-0de86512fee43662c172.png" alt="Exchange" loading="lazy" />
        <p>Artwork by <a href="https://www.exoticcancer.com" target="_blank" rel="noreferrer noopener">Exotic Cancer</a></p>
      </div>
    </section>
  )
}

function BeginningsPage({ go }: { go: (path: string) => void }) {
  const nav = (path: string) => (e: ReactMouseEvent) => {
    e.preventDefault()
    go(path)
  }
  return (
    <section className="trystfaq">
      <div className="trystfaq__hero trystfaq__hero--about">
        <div className="trystfaq__container">
          <div className="trystfaq__hero-row">
            <img
              className="trystfaq__about-logo"
              src="https://discovery.tryst.a4cdn.org/packs/static/images/logo-light-1388b98717b640b030d3.svg"
              alt="Tryst.link"
            />
            <h1>The beginnings of Tryst</h1>
          </div>
        </div>
      </div>

      <div className="trystfaq__band trystfaq__band--about-lead">
        <div className="trystfaq__container">
          <div className="trystfaq__about-lead">
            <p>
              We are a platform which puts escorts, BDSM, massage providers, and adult entertainers first. We include all
              genders and demographics, provide fair pricing, and focus on continual development. Sex Workers across the globe
              needed a new, reliable, and better{' '}
              <a href="/blog/best-backpage-alternatives-that-real-escorts-actually-use-written-by-an-escort/" onClick={nav('/blog/best-backpage-alternatives-that-real-escorts-actually-use-written-by-an-escort/')}>
                Backpage alternative
              </a>, so we stepped in.
            </p>
            <p>
              We believe in being part of change in the sex industry in digital spaces. The internet has been a great boon for
              sex workers throughout the world, giving most the ability to work independently. This has dramatically decreased
              the risk of exploitation from third parties. Our research and experience in sex work has lead us to three main
              goals.
            </p>
          </div>
        </div>
      </div>

      <div className="trystfaq__band trystfaq__band--tint">
        <div className="trystfaq__container">
          <h2 className="trystfaq__section-title">What are we trying to achieve?</h2>
          <div className="trystfaq__grid">
            <article className="trystfaq__card">
              <h3>Bring the overall cost of advertising down for sex workers</h3>
              <div className="trystfaq__body">
                <p>Part of our aim with Tryst, is to build a platform which allows sex workers of all financial standings to access clients. To execute this thus far we are offering a free plan which is manually verified with access to features like available now. We have also structured our memberships to be non exploitative and significantly less expensive than any other large verified platform.</p>
              </div>
            </article>
            <article className="trystfaq__card">
              <h3>Provide a platform which helps cater to all genders and demographics</h3>
              <div className="trystfaq__body">
                <p>We have developed an affirmative action policy to prioritise the employment of marginalised communities. Our team is diverse, supportive of one another and committed to the platform. Where we are lacking experience, we endeavour to always consult with workers from relevant communities.</p>
              </div>
            </article>
            <article className="trystfaq__card">
              <h3>Help fund organisations fighting for sex workers rights, the decriminalisation of sex work, and against exploitation and human trafficking in the sex industry</h3>
              <div className="trystfaq__body">
                <p>Millions of sex workers and victims of human trafficking across the world are suffering under the criminalisation of sex work. Sex workers are often the closest contacts to trafficking victims and choose not to report out of fear for their own safety. If sex work was decriminalised, these victims would not only be easier to find and help but it would drastically reduce the amount of violence and abuse directed towards sex workers. We are dedicated to financially backing the organisations involved in fighting for the rights and lives of sex workers and trafficking victims and have thus far financially and/or technically supported over 20 organisations. We also support forward thinking digital rights advocates and others whose values align with our own.</p>
              </div>
            </article>
          </div>
        </div>
      </div>

      <div className="trystfaq__artwork">
        <div className="trystfaq__artwork-image" aria-hidden="true" />
        <p className="trystfaq__artwork-credit">
          Artwork by <a href="https://www.exoticcancer.com" target="_blank" rel="noreferrer">Exotic Cancer</a>
        </p>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* Application                                                         */
/* ------------------------------------------------------------------ */
export default function App() {
  const [route, setRoute] = useState<Route>(() => routeFromPath(window.location.pathname + window.location.search))
  const [ageState, setAgeState] = useState<'pending' | 'agreed' | 'declined'>(() => {
    try {
      return localStorage.getItem('tryst-age-ok') === 'yes' ? 'agreed' : 'pending'
    } catch {
      return 'pending'
    }
  })
  const [filters, setFilters] = useState<Filters>(emptyFilters)
  const [saved, setSaved] = useState<number[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('tryst-saved') ?? '[]') as number[]
    } catch {
      return []
    }
  })
  const [notice, setNotice] = useState('')
  const [menuOpen, setMenuOpen] = useState(false)
  const [page, setPage] = useState(() => route.pageNumber ?? 1)
  const [hiddenIds, setHiddenIds] = useState<Set<number>>(new Set())
  const hideProfile = useCallback((id: number) => {
    setHiddenIds(prev => {
      if (prev.has(id)) return prev
      const next = new Set(prev)
      next.add(id)
      return next
    })
  }, [])

  // Keep local `page` state in sync with the URL's ?page=N when the route changes
  useEffect(() => {
    if (route.pageNumber && route.pageNumber !== page) setPage(route.pageNumber)
    else if (!route.pageNumber && page !== 1) setPage(1)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route.page, route.category, route.pageNumber])

  // Pre-apply city filter from URLs like /us/escorts/washington/seattle
  useEffect(() => {
    if (route.page === 'search' && route.city) {
      const next = { ...emptyFilters, city: route.city }
      setFilters(next)
      setAppliedFilters(next)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route.page, route.city])

  // Pre-apply gender filter from URLs like /search/male, /search/female, …
  useEffect(() => {
    if (route.page !== 'search') return
    const slug = route.category
    const slugToGender: Record<string, string> = {
      female: 'Female',
      male: 'Male',
      'non-binary': 'Non-binary',
      trans: 'Trans Only',
    }
    if (slug && slugToGender[slug]) {
      const gender = slugToGender[slug]
      const sync = (current: Filters): Filters =>
        current.genders.length === 1 && current.genders[0] === gender
          ? current
          : { ...current, genders: [gender], gender, genderPicked: true }
      setFilters(sync)
      setAppliedFilters(sync)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route.page, route.category])

  const go = useCallback((path: string) => {
    window.history.pushState({}, '', path)
    setRoute(routeFromPath(path + (path.includes('?') ? '' : window.location.search)))
    window.scrollTo({ top: 0 })
  }, [])

  useEffect(() => {
    const onPopState = () => setRoute(routeFromPath(window.location.pathname + window.location.search))
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  // Global Header hide-on-scroll-down / show-on-scroll-up.
  // Toggles --beeline-top CSS variable that .beeline { top: var(--beeline-top) } reads.
  useEffect(() => {
    let prevY = window.scrollY
    let ticking = false
    const root = document.documentElement
    const update = () => {
      const curY = window.scrollY
      const atTop = curY < 80
      const scrollingDown = curY > prevY + 2
      const scrollingUp = curY < prevY - 2
      if (atTop) {
        root.style.setProperty('--beeline-top', '0')
      } else if (scrollingDown) {
        root.style.setProperty('--beeline-top', 'calc(var(--header-height, 64px) * -1)')
      } else if (scrollingUp) {
        root.style.setProperty('--beeline-top', '0')
      }
      prevY = curY
      ticking = false
    }
    const onScroll = () => {
      if (!ticking) {
        requestAnimationFrame(update)
        ticking = true
      }
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      root.style.setProperty('--beeline-top', '0')
    }
  }, [])

  const openProfileId = useCallback((id: number) => {
    const p = profilesById.get(id)
    go(p?.href || `/profile/${id}`)
  }, [go])

  useEffect(() => {
    localStorage.setItem('tryst-saved', JSON.stringify(saved))
  }, [saved])

  useEffect(() => {
    const suffix = 'Tryst.link: Find independent escorts'
    const searchTitles: Record<string, string> = {
      'more-available': 'Escorts available now',
      'more-recent': 'Recently active escorts',
      'all-escorts': 'All escorts',
    }
    let title = suffix
    if (route.page === 'home') title = suffix
    else if (route.page === 'search') {
      const label = searchTitles[route.category || ''] ?? 'Search for providers'
      title = `${label} | ${suffix}`
    }
    else if (route.page === 'profile') {
      const p = route.profileHref
        ? profilesByHref.get(route.profileHref)
        : route.profileId ? profilesById.get(route.profileId) : undefined
      title = p ? `${p.name} | ${suffix}` : suffix
    }
    else if (route.page === 'locations') title = `Tryst around the world | ${suffix}`
    else if (route.page === 'memberships') title = `Memberships | ${suffix}`
    else if (route.page === 'blog') title = `Blog | ${suffix}`
    else if (route.page === 'client-guide') title = `Client Resources | ${suffix}`
    else if (route.page === 'sex-work-faq') title = `Sex work FAQ | ${suffix}`
    else if (route.page === 'faq') title = `Frequently Asked Questions | ${suffix}`
    else if (route.page === 'kb') title = 'Tryst Knowledge Base'
    else if (route.page === 'social') title = `Finding Tryst.link Online | ${suffix}`
    else if (route.page === 'sign-up') title = `Join Tryst.link | ${suffix}`
    else if (route.page === 'report') title = `Report this profile | ${suffix}`
    else if (route.page === 'message') title = `Message | ${suffix}`
    else if (route.page === 'legal') {
      const legal = LEGAL_PAGES[route.legalSlug || '']
      title = `${legal?.title || 'Legal'} | ${suffix}`
    }
    else if (route.page === 'beginnings') title = `About | ${suffix}`
    document.title = title
  }, [route])

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(''), 5000)
    return () => window.clearTimeout(timer)
  }, [notice])

  const [appliedFilters, setAppliedFilters] = useState<Filters>(emptyFilters)
  const source = useMemo(() => {
    // Carousel "See all" routes use the real profile dataset, not the Figma
    // subset in categories.json.
    if (route.category === 'more-available') {
      return profiles.filter(p => p.availability === 'Available')
    }
    if (route.category === 'more-recent' || route.category === 'all-escorts') {
      return profiles
    }
    // All other routes (/search, /search/female, /search/blonde, …): use
    // the real profiles; filter chips are cosmetic for the dimensions we
    // don't have per-profile data on.
    return profiles
  }, [route.category])
  const results = useMemo(() => applyFilters(appliedFilters, source), [appliedFilters, source])
  const visibleProfiles = useMemo(
    () => (hiddenIds.size > 0 ? profiles.filter(p => !hiddenIds.has(p.id)) : profiles),
    [hiddenIds],
  )
  const availableNow = useMemo(() => visibleProfiles.slice(0, 12), [visibleProfiles])
  const recentlyActive = useMemo(() => visibleProfiles.slice(12, 24), [visibleProfiles])

  const update = (next: Partial<Filters>) => setFilters(current => ({ ...current, ...next }))
  const applySearch = () => setAppliedFilters({ ...filters })
  const toggleSave = (id: number) =>
    setSaved(items => (items.includes(id) ? items.filter(item => item !== id) : [...items, id]))

  const pickTag = (tag: string) => {
    const slug = tagToCategory[tag]
    setPage(1)
    setFilters(current => ({ ...emptyFilters, distance: current.distance, label: slug ? '' : tag }))
    go(slug ? `/search/${slug}` : '/search')
  }

  const changeGender = () => {
    setAgeState('agreed')
    try { localStorage.setItem('tryst-age-ok', 'yes') } catch { /* ignore */ }
    go('/search')
    window.setTimeout(() => document.querySelector<HTMLElement>('.inline-checkbutton__input')?.focus(), 60)
  }

  const profile = (route.profileHref ? profilesByHref.get(route.profileHref) : undefined)
    ?? (route.profileId ? profilesById.get(route.profileId) : undefined)
    ?? profiles[0]
  const perPage = 24
  // Drop profiles whose image 404'd this session so the count/pages stay honest.
  const visibleResults = useMemo(
    () => (hiddenIds.size > 0 ? results.filter(p => !hiddenIds.has(p.id)) : results),
    [results, hiddenIds],
  )
  const realPages = Math.max(1, Math.ceil(visibleResults.length / perPage))
  const current = page
  const wrapIndex = ((current - 1) % realPages)
  const pageItems = visibleResults.slice(wrapIndex * perPage, (wrapIndex + 1) * perPage)

  let main: ReactNode = null
  if (route.page === 'home') {
    main = (
      <>
        <Hero />
        <SearchBar
          filters={filters}
          onChange={next => update(next)}
          onSubmit={() => {
            applySearch()
            const slug = filters.genders.length === 1 ? genderToCategory[filters.genders[0]] : undefined
            go(slug ? `/search/${slug}` : '/search')
          }}
        />
        <ProfileList
          title="Available now"
          items={availableNow}
          saved={saved}
          onToggleSave={toggleSave}
          onOpen={openProfileId}
          onSeeAll={() => go('/search/more-available')}
          onHide={hideProfile}
        />
        <div className="spacer-41" />
        <ProfileList
          title="Recently active"
          items={recentlyActive}
          saved={saved}
          onToggleSave={toggleSave}
          onOpen={openProfileId}
          onSeeAll={() => go('/search/more-recent')}
          spaced
          onHide={hideProfile}
        />
        <Browse onPick={pickTag} />
        <HomeContent onPick={pickTag} onNotice={setNotice} onGo={go} />
      </>
    )
  } else if (route.page === 'search') {
    const categoryTitles: Record<string, string> = {
      'more-available': 'Escorts available now',
      'more-recent': 'Recently active escorts',
      'all-escorts': 'All escorts',
    }
    const categoryTitle = route.city
      ? `${route.city} escorts`
      : categoryTitles[route.category || ''] ?? ''
    // Cosmetic totals that match tryst.link's live numbers (we scraped a subset).
    // Only shown when no filter is applied; once the user narrows the search,
    // the real filtered count takes over.
    const TRYST_TOTAL = 34110
    const TRYST_AVAILABLE_NOW = 4347
    const filtersActive = filters.genders.length > 0 || filters.city.trim().length > 0
      || filters.category !== 'Any' || filters.availability !== 'Any time'
      || filters.travelling || Boolean(filters.label)
    let displayTotal = visibleResults.length
    if (!filtersActive) {
      if (route.category === 'more-available') displayTotal = Math.max(0, TRYST_AVAILABLE_NOW - hiddenIds.size)
      else if (route.category === 'all-escorts' || !route.category) displayTotal = Math.max(0, TRYST_TOTAL - hiddenIds.size)
    }
    const displayPages = Math.max(1, Math.ceil(displayTotal / perPage))
    main = (
      <ResultsPage
        title={categoryTitle}
        isCategoryView={Boolean(categoryTitle)}
        items={pageItems}
        total={displayTotal}
        page={current}
        pages={displayPages}
        filters={filters}
        onChange={next => update(next)}
        onSubmit={() => {
          setPage(1)
          applySearch()
          const slug = filters.genders.length === 1 ? genderToCategory[filters.genders[0]] : undefined
          go(slug ? `/search/${slug}` : '/search')
        }}
        saved={saved}
        onToggleSave={toggleSave}
        onOpen={openProfileId}
        onPage={next => {
          setPage(next)
          const base = route.city
            ? window.location.pathname
            : route.category === 'all-escorts'
              ? '/escorts'
              : route.category ? `/search/${route.category}` : '/search'
          window.history.pushState({}, '', next === 1 ? base : `${base}?page=${next}`)
          window.scrollTo({ top: 0 })
        }}
        onReset={() => {
          setPage(1)
          setFilters(emptyFilters)
          setAppliedFilters(emptyFilters)
        }}
        onPick={pickTag}
        onHide={hideProfile}
      />
    )
  } else if (route.page === 'profile') {
    main = (
      <ProfilePage
        profile={profile}
        saved={saved.includes(profile.id)}
        onToggleSave={() => toggleSave(profile.id)}
        onBack={() => go('/search')}
        onNotice={setNotice}
        allProfiles={visibleProfiles}
        savedIds={saved}
        onToggleSaveId={toggleSave}
        onOpenProfile={openProfileId}
        onHide={hideProfile}
        go={go}
      />
    )
  } else if (route.page === 'blog') {
    main = (
      <BlogShell
        active="home"
        go={go}
        posts={blogPostsFull}
        onNotice={setNotice}
      />
    )
  } else if (route.page === 'client-guide') {
    main = (
      <BlogShell
        active="client resources"
        go={go}
        intro={{
          title: 'Client Resources',
          body: 'Be the perfect client when booking an escort, BDSM provider or massage provider with the Tryst.link Client Guide.',
        }}
        posts={clientPosts}
        onNotice={setNotice}
      />
    )
  } else if (route.page === 'sex-work-faq') {
    main = <SexWorkFaqPage go={go} onNotice={setNotice} />
  } else if (route.page === 'faq') {
    main = <FaqPage go={go} />
  } else if (route.page === 'kb') {
    main = <KbPage go={go} />
  } else if (route.page === 'social') {
    main = <SocialPage />
  } else if (route.page === 'sign-up') {
    main = <SignUpPage signupType={route.signupType} go={go} onNotice={setNotice} />
  } else if (route.page === 'report') {
    main = <ReportPage profileId={route.reportProfileId} type={route.reportType} go={go} onNotice={setNotice} />
  } else if (route.page === 'message') {
    main = <MessagePage profileHref={route.messageProfileHref || ''} />
  } else if (route.page === 'legal') {
    main = <LegalPage slug={route.legalSlug || ''} />
  } else if (route.page === 'beginnings') {
    main = <BeginningsPage go={go} />
  } else if (route.page === 'locations') {
    main = <LocationsPage go={go} />
  } else if (route.page === 'memberships') {
    main = <MembershipsPage />
  } else if (route.page === 'blog-post') {
    main = <BlogPostPage slug={route.slug || ''} go={go} />
  }

  return (
    <div className="site">
      {!['blog', 'client-guide', 'blog-post', 'kb'].includes(route.page) && (
        <Header go={go} minimal={route.page === 'sign-up'} />
      )}
      <main className={['blog', 'client-guide', 'blog-post', 'kb'].includes(route.page) ? undefined : 'body-top'}>{main}</main>
      {!['blog', 'client-guide', 'blog-post', 'kb', 'sign-up'].includes(route.page) && (
        <Footer go={go} gender={filters.gender} onChangeGender={changeGender} />
      )}

      {/* Mobile-only sticky bottom nav (hidden on desktop via CSS). Not shown on the minimal sign-up landing. */}
      {route.page !== 'sign-up' && (
      <nav className="beeline__mobile-footer mobile-only" aria-label="Mobile">
        <ul className="beeline__mobile-footer-container">
          <li>
            <a className="beeline__mobile-footer-link" href="/escorts" onClick={nav(go, '/escorts')}>
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" className="beeline__mobile-footer-link-icon" aria-hidden="true">
                <path d="M416 208c0 45.9-14.9 88.3-40 122.7L502.6 457.4c12.5 12.5 12.5 32.8 0 45.3s-32.8 12.5-45.3 0L330.7 376c-34.4 25.2-76.8 40-122.7 40C93.1 416 0 322.9 0 208S93.1 0 208 0S416 93.1 416 208zM208 352a144 144 0 1 0 0-288 144 144 0 1 0 0 288z" />
              </svg>
              <span className="beeline__mobile-footer-link-text">Search</span>
            </a>
          </li>
          <li>
            <a className="beeline__mobile-footer-link" href={LOGIN_URL}>
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 512" className="beeline__mobile-footer-link-icon" aria-hidden="true">
                <path d="M96 128a128 128 0 1 1 256 0A128 128 0 1 1 96 128zM0 482.3C0 383.8 79.8 304 178.3 304l91.4 0C368.2 304 448 383.8 448 482.3c0 16.4-13.3 29.7-29.7 29.7L29.7 512C13.3 512 0 498.7 0 482.3zM625 177L497 305c-9.4 9.4-24.6 9.4-33.9 0l-64-64c-9.4-9.4-9.4-24.6 0-33.9s24.6-9.4 33.9 0l47 47L591 143c9.4-9.4 24.6-9.4 33.9 0s9.4 24.6 0 33.9z" />
              </svg>
              <span className="beeline__mobile-footer-link-text">Log in</span>
            </a>
          </li>
          <li>
            <a className="beeline__mobile-footer-link" href="/sign-up" onClick={nav(go, '/sign-up')}>
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 512" className="beeline__mobile-footer-link-icon" aria-hidden="true">
                <path d="M96 128a128 128 0 1 1 256 0A128 128 0 1 1 96 128zM0 482.3C0 383.8 79.8 304 178.3 304l91.4 0C368.2 304 448 383.8 448 482.3c0 16.4-13.3 29.7-29.7 29.7L29.7 512C13.3 512 0 498.7 0 482.3zM504 312l0-64-64 0c-13.3 0-24-10.7-24-24s10.7-24 24-24l64 0 0-64c0-13.3 10.7-24 24-24s24 10.7 24 24l0 64 64 0c13.3 0 24 10.7 24 24s-10.7 24-24 24l-64 0 0 64c0 13.3-10.7 24-24 24s-24-10.7-24-24z" />
              </svg>
              <span className="beeline__mobile-footer-link-text">Sign up</span>
            </a>
          </li>
          <li>
            <button
              type="button"
              className="beeline__mobile-footer-link beeline__mobile-footer-link--button"
              aria-controls="beeline-submenu"
              aria-haspopup="true"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen(open => !open)}
            >
              <span className="beeline__hamburger"><span /><span /><span /><span /></span>
              <span className="beeline__mobile-footer-link-text">{menuOpen ? 'Close' : 'Menu'}</span>
            </button>
          </li>
        </ul>
      </nav>
      )}

      {route.page !== 'sign-up' && (
      <nav
        aria-label="Main"
        className={`beeline__main-navigation mobile-only${menuOpen ? ' beeline__main-navigation--open' : ''}`}
        id="beeline-submenu"
        aria-expanded={menuOpen}
      >
        <ul className="mobile-only beeline__link-list">
          <li>
            <a
              className="beeline__anchor beeline__anchor--memberships beeline__anchor--with-icon beeline__anchor--large"
              href="/memberships"
              onClick={e => { e.preventDefault(); setMenuOpen(false); go('/memberships') }}
            >
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 576 512" aria-hidden="true" className="beeline__icon beeline__icon--mobile-drawer" height="24">
                <path d="M64 64C28.7 64 0 92.7 0 128L0 384c0 35.3 28.7 64 64 64l448 0c35.3 0 64-28.7 64-64l0-256c0-35.3-28.7-64-64-64L64 64zM272 192l224 0c8.8 0 16 7.2 16 16s-7.2 16-16 16l-224 0c-8.8 0-16-7.2-16-16s7.2-16 16-16zM256 304c0-8.8 7.2-16 16-16l224 0c8.8 0 16 7.2 16 16s-7.2 16-16 16l-224 0c-8.8 0-16-7.2-16-16zM164 152l0 13.9c7.5 1.2 14.6 2.9 21.1 4.7c10.7 2.8 17 13.8 14.2 24.5s-13.8 17-24.5 14.2c-11-2.9-21.6-5-31.2-5.2c-7.9-.1-16 1.8-21.5 5c-4.8 2.8-6.2 5.6-6.2 9.3c0 1.8 .1 3.5 5.3 6.7c6.3 3.8 15.5 6.7 28.3 10.5l.7 .2c11.2 3.4 25.6 7.7 37.1 15c12.9 8.1 24.3 21.3 24.6 41.6c.3 20.9-10.5 36.1-24.8 45c-7.2 4.5-15.2 7.3-23.2 9l0 13.8c0 11-9 20-20 20s-20-9-20-20l0-14.6c-10.3-2.2-20-5.5-28.2-8.4c-2.1-.7-4.1-1.4-6.1-2.1c-10.5-3.5-16.1-14.8-12.6-25.3s14.8-16.1 25.3-12.6c2.5 .8 4.9 1.7 7.2 2.4c13.6 4.6 24 8.1 35.1 8.5c8.6 .3 16.5-1.6 21.4-4.7c4.1-2.5 6-5.5 5.9-10.5c0-2.9-.8-5-5.9-8.2c-6.3-4-15.4-6.9-28-10.7l-1.7-.5c-10.9-3.3-24.6-7.4-35.6-14c-12.7-7.7-24.6-20.5-24.7-40.7c-.1-21.1 11.8-35.7 25.8-43.9c6.9-4.1 14.5-6.8 22.2-8.5l0-14c0-11 9-20 20-20s20 9 20 20z" />
              </svg>
              Membership &amp; Pricing
            </a>
          </li>
          <li>
            <a
              className="beeline__anchor beeline__anchor--locations beeline__anchor--with-icon beeline__anchor--large"
              href="/locations"
              onClick={e => { e.preventDefault(); setMenuOpen(false); go('/locations') }}
            >
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" aria-hidden="true" className="beeline__icon beeline__icon--mobile-drawer" height="24">
                <path d="M320 64A64 64 0 1 0 192 64a64 64 0 1 0 128 0zm-96 96c-35.3 0-64 28.7-64 64l0 48c0 17.7 14.3 32 32 32l1.8 0 11.1 99.5c1.8 16.2 15.5 28.5 31.8 28.5l38.7 0c16.3 0 30-12.3 31.8-28.5L318.2 304l1.8 0c17.7 0 32-14.3 32-32l0-48c0-35.3-28.7-64-64-64l-64 0zM132.3 394.2c13-2.4 21.7-14.9 19.3-27.9s-14.9-21.7-27.9-19.3c-32.4 5.9-60.9 14.2-82 24.8c-10.5 5.3-20.3 11.7-27.8 19.6C6.4 399.5 0 410.5 0 424c0 21.4 15.5 36.1 29.1 45c14.7 9.6 34.3 17.3 56.4 23.4C130.2 504.7 190.4 512 256 512s125.8-7.3 170.4-19.6c22.1-6.1 41.8-13.8 56.4-23.4c13.7-8.9 29.1-23.6 29.1-45c0-13.5-6.4-24.5-14-32.6c-7.5-7.9-17.3-14.3-27.8-19.6c-21-10.6-49.5-18.9-82-24.8c-13-2.4-25.5 6.3-27.9 19.3s6.3 25.5 19.3 27.9c30.2 5.5 53.7 12.8 69 20.5c3.2 1.6 5.8 3.1 7.9 4.5c3.6 2.4 3.6 7.2 0 9.6c-8.8 5.7-23.1 11.8-43 17.3C374.3 457 318.5 464 256 464s-118.3-7-157.7-17.9c-19.9-5.5-34.2-11.6-43-17.3c-3.6-2.4-3.6-7.2 0-9.6c2.1-1.4 4.8-2.9 7.9-4.5c15.3-7.7 38.8-14.9 69-20.5z" />
              </svg>
              Locations
            </a>
          </li>
          <li>
            <a
              className="beeline__anchor beeline__anchor--tlc_donation_matching beeline__anchor--with-icon beeline__anchor--large"
              href="/tlc-donation-matching"
              onClick={e => { e.preventDefault(); setMenuOpen(false); go('/tlc-donation-matching') }}
            >
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 576 512" aria-hidden="true" className="beeline__icon beeline__icon--mobile-drawer" height="24">
                <path d="M163.9 136.9c-29.4-29.8-29.4-78.2 0-108s77-29.8 106.4 0l17.7 18 17.7-18c29.4-29.8 77-29.8 106.4 0s29.4 78.2 0 108L310.5 240.1c-6.2 6.3-14.3 9.4-22.5 9.4s-16.3-3.1-22.5-9.4L163.9 136.9zM568.2 336.3c13.1 17.8 9.3 42.8-8.5 55.9L433.1 485.5c-23.4 17.2-51.6 26.5-80.7 26.5L192 512 32 512c-17.7 0-32-14.3-32-32l0-64c0-17.7 14.3-32 32-32l36.8 0 44.9-36c22.7-18.2 50.9-28 80-28l78.3 0 16 0 64 0c17.7 0 32 14.3 32 32s-14.3 32-32 32l-64 0-16 0c-8.8 0-16 7.2-16 16s7.2 16 16 16l120.6 0 119.7-88.2c17.8-13.1 42.8-9.3 55.9 8.5zM193.6 384l-.9 0c.3 0 .6 0 .9 0z" />
              </svg>
              TLC donation matching
            </a>
          </li>
          <li>
            <a
              className="beeline__anchor beeline__anchor--sex_work_resources beeline__anchor--with-icon beeline__anchor--large"
              href="/blog/sex-work-resources/"
              onClick={e => { e.preventDefault(); setMenuOpen(false); go('/blog/sex-work-resources/') }}
            >
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" aria-hidden="true" className="beeline__icon beeline__icon--mobile-drawer" height="24">
                <path d="M256 512A256 256 0 1 0 256 0a256 256 0 1 0 0 512zM216 336l24 0 0-64-24 0c-13.3 0-24-10.7-24-24s10.7-24 24-24l48 0c13.3 0 24 10.7 24 24l0 88 8 0c13.3 0 24 10.7 24 24s-10.7 24-24 24l-80 0c-13.3 0-24-10.7-24-24s10.7-24 24-24zm40-208a32 32 0 1 1 0 64 32 32 0 1 1 0-64z" />
              </svg>
              Resources
            </a>
            <ul className="beeline__link-list">
              <li><a className="beeline__anchor beeline__anchor--blog" href="/blog" onClick={e => { e.preventDefault(); setMenuOpen(false); go('/blog') }}>Tryst Blog</a></li>
              <li><a className="beeline__anchor beeline__anchor--sex_work_resources" href="/blog/sex-work-resources/" onClick={e => { e.preventDefault(); setMenuOpen(false); go('/blog/sex-work-resources/') }}>Resources</a></li>
              <li><a className="beeline__anchor beeline__anchor--client_guide" href="/blog/escort-terms-owo-fbsm-bbbj/" onClick={e => { e.preventDefault(); setMenuOpen(false); go('/blog/escort-terms-owo-fbsm-bbbj/') }}>Good Client Guide</a></li>
              <li><a className="beeline__anchor beeline__anchor--sex_work_faq" href="/sex-work-faq" onClick={e => { e.preventDefault(); setMenuOpen(false); go('/sex-work-faq') }}>Sex work FAQ</a></li>
              <li><a className="beeline__anchor beeline__anchor--faq" href="/faq" onClick={e => { e.preventDefault(); setMenuOpen(false); go('/faq') }}>Tryst.link FAQ</a></li>
              <li><a className="beeline__anchor" href="https://www.acceptancematters.org/" target="_blank" rel="noreferrer" onClick={() => setMenuOpen(false)}>Acceptance Matters</a></li>
            </ul>
          </li>
          <li>
            <a
              className="beeline__anchor beeline__anchor--about beeline__anchor--with-icon beeline__anchor--large"
              href="/about"
              onClick={e => { e.preventDefault(); setMenuOpen(false); go('/about') }}
            >
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 384 512" aria-hidden="true" className="beeline__icon beeline__icon--mobile-drawer" height="24">
                <path d="M272 384c9.6-31.9 29.5-59.1 49.2-86.2c5.2-7.1 10.4-14.2 15.4-21.4c19.8-28.5 31.4-63 31.4-100.3C368 78.8 289.2 0 192 0S16 78.8 16 176c0 37.3 11.6 71.9 31.4 100.3c5 7.2 10.2 14.3 15.4 21.4c19.8 27.1 39.7 54.4 49.2 86.2l160 0zM192 512c44.2 0 80-35.8 80-80l0-16-160 0 0 16c0 44.2 35.8 80 80 80zM112 176c0 8.8-7.2 16-16 16s-16-7.2-16-16c0-61.9 50.1-112 112-112c8.8 0 16 7.2 16 16s-7.2 16-16 16c-44.2 0-80 35.8-80 80z" />
              </svg>
              Platform
            </a>
            <ul className="beeline__link-list">
              <li><a className="beeline__anchor beeline__anchor--support_root" href="/en-gb" onClick={e => { e.preventDefault(); setMenuOpen(false); go('/en-gb') }}>Knowledge Base</a></li>
              <li><a className="beeline__anchor beeline__anchor--about" href="/about" onClick={e => { e.preventDefault(); setMenuOpen(false); go('/about') }}>About</a></li>
              <li><a className="beeline__anchor beeline__anchor--social" href="/social" onClick={e => { e.preventDefault(); setMenuOpen(false); go('/social') }}>Social</a></li>
            </ul>
          </li>
        </ul>
      </nav>
      )}

      {ageState !== 'agreed' && (
        <AgeGate
          gender={filters.gender}
          declined={ageState === 'declined'}
          onAgree={() => {
            try { localStorage.setItem('tryst-age-ok', 'yes') } catch { /* ignore */ }
            setAgeState('agreed')
          }}
          onDecline={() => setAgeState('declined')}
          onChangeGender={changeGender}
        />
      )}

      {notice && (
        <div className="toast" role="status">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice('')} aria-label="Close notice">
            ×
          </button>
        </div>
      )}
    </div>
  )
}
