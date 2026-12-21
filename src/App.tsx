import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent, MouseEvent as ReactMouseEvent, ReactNode } from 'react'
import './App.css'
import { icons } from './icons'
import heroArt from './assets/figma/home-hero.png'
import heroArtWide from './assets/figma/home-hero-wide.png'
import {
  beginningsGoals,
  blogImages,
  blogNav,
  blogPostsFull,
  blogTags,
  clientPosts,
  faqVideos,
  sexWorkFaq,
} from './pages'
import type { BlogCard } from './pages'
import {
  availabilityOptions,
  categories,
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
  sortOptions,
  supportColumns,
  testimonials,
} from './data'
import type { Profile } from './data'

/* In the Figma file the hero and footer logo <img> elements are empty (the
   file was imported from the web and those images were not embedded).
   Their exact space is reserved so the layout matches the design.
   Set to true to show local logo placeholders. */
const SHOW_PLACEHOLDER_LOGOS = false

/* ------------------------------------------------------------------ */
/* Routing                                                             */
/* ------------------------------------------------------------------ */
type Route = {
  page:
    | 'home' | 'search' | 'profile'
    | 'blog' | 'client-guide' | 'sex-work-faq' | 'beginnings' | 'locations' | 'memberships'
  profileId?: number
  profileHref?: string
  category?: string
  pageNumber?: number
}

function routeFromPath(path: string): Route {
  // Strip query string for path matching, then parse ?page=N
  const [pathname, query = ''] = path.split('?')
  const params = new URLSearchParams(query)
  const pageNumber = Number(params.get('page')) || undefined
  const profileMatch = pathname.match(/^\/profile\/(\d+)/)
  if (profileMatch) return { page: 'profile', profileId: Number(profileMatch[1]) }
  const slugMatch = pathname.match(/^\/(escort|online|massage|bdsm|duo)\/[^/?#]+/i)
  if (slugMatch) return { page: 'profile', profileHref: pathname }
  if (pathname.startsWith('/blog/client-resources')) return { page: 'client-guide' }
  if (pathname.startsWith('/blog')) return { page: 'blog' }
  if (pathname.startsWith('/sex-work-faq')) return { page: 'sex-work-faq' }
  if (pathname.startsWith('/about/beginnings')) return { page: 'beginnings' }
  if (pathname.startsWith('/locations')) return { page: 'locations' }
  if (pathname.startsWith('/memberships')) return { page: 'memberships' }
  const searchMatch = pathname.match(/^\/search\/([a-z0-9-]+)/)
  if (searchMatch) return { page: 'search', category: searchMatch[1], pageNumber }
  if (pathname.startsWith('/search')) return { page: 'search', pageNumber }
  if (pathname.startsWith('/escorts')) return { page: 'search', category: 'all-escorts', pageNumber }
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
          {/* Login y Sign up deshabilitados por ahora: el flujo de login lo desarrolla
              otro colega en su propio proyecto/dominio.
              TODO: apuntar al dominio de login en .link cuando esté listo. */}
          <a href="/login" onClick={event => event.preventDefault()}>Log in</a>
          <span>or</span>
          <a href="/sign-up" onClick={event => event.preventDefault()}>Sign up</a>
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
    // 'Sign Up' y 'Login' deshabilitados por ahora: el login lo hace otro colega.
    Home: '/',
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
              <img
                className="footer--logo"
                alt="Tryst.link"
                src="https://discovery.tryst.a4cdn.org/packs/static/images/logo-dark-8e6535aacea5e45e9daa.svg"
              />
              <img
                className="footer--a4"
                alt="Assembly Four"
                src="https://discovery.tryst.a4cdn.org/packs/static/images/a4-project-7aa67929cda298dae2ec.svg"
              />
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
              key={city}
              href="/search"
              onClick={event => {
                event.preventDefault()
                go('/search')
              }}
            >
              {city}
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
}) {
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
    let prevY = window.scrollY
    let ticking = false
    const root = document.documentElement
    const update = () => {
      const curY = window.scrollY
      const bar = document.querySelector('.profile__jumpbar') as HTMLElement | null
      const atTop = curY < 80
      const scrollingDown = curY > prevY
      if (atTop) {
        // at the very top: navbar visible, jumpbar hidden
        root.style.setProperty('--beeline-top', '0')
        bar?.classList.add('profile__jumpbar--hidden')
      } else if (scrollingDown) {
        // scrolling down: navbar hides, jumpbar takes its place
        root.style.setProperty('--beeline-top', 'calc(var(--header-height, 64px) * -1)')
        bar?.classList.remove('profile__jumpbar--hidden')
      } else if (curY < prevY) {
        // scrolling up: navbar returns, jumpbar slides out
        root.style.setProperty('--beeline-top', '0')
        bar?.classList.add('profile__jumpbar--hidden')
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
          <button type="button" className="profile__report-btn" onClick={demo('Report')}>Report this profile</button>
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
            <button type="button" className="btn-red profile__message-btn" onClick={demo('Message')}>
              <span className="profile__msg-icon">&#9993;</span> Message Me
            </button>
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
function SexWorkFaqPage({ go, onNotice }: { go: (path: string) => void; onNotice: (m: string) => void }) {
  return (
    <>
      <section className="pagehead">
        <h1>Frequently Asked Questions About Sex Work</h1>
      </section>

      <section className="band band--faq">
        <div className="wrap-1320 faq">
          {sexWorkFaq.map(item => (
            <div className="faq__cell" key={item.q}>
              <div className="panel panel--tint faq__card">
                <h2>{item.q}</h2>
                {item.a.map((para, i) => (
                  <p className="panel__p" key={i} style={i === 0 ? undefined : { paddingTop: 16 }}>
                    {para}
                  </p>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="band band--tint band--faqcta">
        <div className="faq__cta">
          <h2>Want to know more about sex work?</h2>
          <p>
            Most places in the world will have a sex worker organisation or harm reduction group who are dedicated to helping
            workers. These groups often have a multitude of educational resources, as well as reducing the harm perpetuated to
            sex workers and trafficking victims. We&rsquo;ve put together a <L>global list of organisations</L> working to better
            the lives of sex workers.
          </p>
          <div className="faq__buttons">
            <button type="button" className="btn-red" onClick={() => onNotice('Demo: would open the global list of organisations.')}>
              Sex Work Resources
            </button>
            <button type="button" className="btn-red" onClick={() => go('/blog')}>
              Tryst Blog
            </button>
          </div>
        </div>

        <div className="wrap-1320 faq__videos">
          {faqVideos.map(title => (
            <div className="faq__video" key={title}>
              <span className="faq__thumb" aria-hidden="true" />
              <p>{title}</p>
            </div>
          ))}
          <div className="faq__playlist">
            <button type="button" className="btn-dark" onClick={() => onNotice('Demo: would open the series playlist.')}>
              Check out the playlist of the whole series
            </button>
          </div>
        </div>

      </section>

      <section className="band">
        <div className="artwork artwork--faq">
          <div className="artwork__media" aria-hidden="true" />
          <p className="artwork__credit">
            Artwork by <L>Exotic Cancer</L>
          </p>
        </div>
      </section>
    </>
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

function BeginningsPage() {
  return (
    <>
      <section className="beginnings">
        <div className="wrap-1320">
          <div className="beginnings__head">
            <div className="beginnings__logo" aria-hidden="true" />
            <h1>The beginnings of Tryst</h1>
          </div>
          <div className="beginnings__lead">
            <p>
              We are a platform which puts escorts, BDSM, massage providers, and adult entertainers first. We include all genders
              and demographics, provide fair pricing, and focus on continual development. Sex Workers across the globe needed a
              new, reliable, and better <L>Backpage alternative</L>, so we stepped in.
            </p>
            <p>
              We believe in being part of change in the sex industry in digital spaces. The internet has been a great boon for sex
              workers throughout the world, giving most the ability to work independently. This has dramatically decreased the
              risk of exploitation from third parties. Our research and experience in sex work has lead us to three main goals.
            </p>
          </div>
        </div>
      </section>

      <section className="band band--tint goals">
        <div className="wrap-1320">
          <h2>What are we trying to achieve?</h2>
          <div className="goals__grid">
            {beginningsGoals.map((goal, i) => (
              <div className={`goals__cell${i === 2 ? ' goals__cell--center' : ''}`} key={goal.title}>
                <div className="panel panel--tint">
                  <h3>{goal.title}</h3>
                  <p className="panel__p">{goal.body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="band">
        <div className="artwork artwork--pad">
          <div className="artwork__media" aria-hidden="true" />
          <p className="artwork__credit">
            Artwork by <L>Exotic Cancer</L>
          </p>
        </div>
      </section>
    </>
  )
}

/* ------------------------------------------------------------------ */
/* Application                                                         */
/* ------------------------------------------------------------------ */
export default function App() {
  const [route, setRoute] = useState<Route>(() => routeFromPath(window.location.pathname + window.location.search))
  const [ageState, setAgeState] = useState<'pending' | 'agreed' | 'declined'>(() =>
    sessionStorage.getItem('tryst-age-ok') === 'yes' ? 'agreed' : 'pending',
  )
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
    else if (route.page === 'profile') title = `${profile.name} | ${suffix}`
    else if (route.page === 'locations') title = `Tryst around the world | ${suffix}`
    else if (route.page === 'memberships') title = `Memberships | ${suffix}`
    else if (route.page === 'blog') title = `Blog | ${suffix}`
    else if (route.page === 'client-guide') title = `Client Resources | ${suffix}`
    else if (route.page === 'sex-work-faq') title = `Sex work FAQ | ${suffix}`
    else if (route.page === 'beginnings') title = `About | ${suffix}`
    document.title = title
  }, [route, profile])

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(''), 5000)
    return () => window.clearTimeout(timer)
  }, [notice])

  const activeCategory = route.category ? categories[route.category] : undefined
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
  const recentlyActive = useMemo(() => profiles.slice(12, 24), [])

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
    sessionStorage.setItem('tryst-age-ok', 'yes')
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
  // `pages` kept as the real page total for callers outside the /search view
  const pages = realPages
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
          items={profiles.slice(0, 12)}
          saved={saved}
          onToggleSave={toggleSave}
          onOpen={openProfileId}
          onSeeAll={() => go('/search/more-available')}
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
    const categoryTitle = categoryTitles[route.category || ''] ?? ''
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
          const base = route.category === 'all-escorts'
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
        allProfiles={results.length > 0 ? results : profiles}
        savedIds={saved}
        onToggleSaveId={toggleSave}
        onOpenProfile={openProfileId}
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
  } else if (route.page === 'beginnings') {
    main = <BeginningsPage />
  } else if (route.page === 'locations') {
    main = <LocationsPage go={go} />
  } else if (route.page === 'memberships') {
    main = <MembershipsPage />
  }

  return (
    <div className="site">
      {!['blog', 'client-guide'].includes(route.page) && (
        <Header go={go} />
      )}
      <main className={['blog', 'client-guide'].includes(route.page) ? undefined : 'body-top'}>{main}</main>
      {!['blog', 'client-guide'].includes(route.page) && (
        <Footer go={go} gender={filters.gender} onChangeGender={changeGender} />
      )}

      {/* Mobile-only sticky bottom nav (hidden on desktop via CSS) */}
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
            <a className="beeline__mobile-footer-link" href="/login" onClick={nav(go, '/login')}>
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

      {ageState !== 'agreed' && (
        <AgeGate
          gender={filters.gender}
          declined={ageState === 'declined'}
          onAgree={() => {
            sessionStorage.setItem('tryst-age-ok', 'yes')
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
