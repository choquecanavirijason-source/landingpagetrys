import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent, ReactNode, SyntheticEvent } from 'react'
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
  docPages,
} from './pages'
import type { BlogCard, DocBlock } from './pages'
import { fullProfileById } from './profiles-full'
import { articleBySlug, articleImage } from './articles'
import type { Article, ArticleBlock } from './articles'
import {
  availabilityOptions,
  categories,
  cityList,
  genderToCategory,
  profilesById,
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
  hasProfilesIn,
  localPhotoFor,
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
    | 'blog' | 'client-guide' | 'sex-work-faq' | 'beginnings'
    | 'doc' | 'support' | 'support-centre' | 'article' | 'wp-error'
    | 'login' | 'signup' | 'password' | 'confirmation' | 'status'
  profileId?: number
  category?: string
  docSlug?: string
  articleSlug?: string
}

function routeFromPath(path: string): Route {
  const profileMatch = path.match(/^\/profile\/(\d+)/)
  if (profileMatch) return { page: 'profile', profileId: Number(profileMatch[1]) }
  if (path.startsWith('/blog/client-resources')) return { page: 'client-guide' }
  const artMatch = path.match(/^\/blog\/([a-z0-9-]+)/)
  if (artMatch && articleBySlug[artMatch[1]]) return { page: 'article', articleSlug: artMatch[1] }
  if (path.startsWith('/acceptance-matters')) return { page: 'wp-error' }
  if (path.startsWith('/blog')) return { page: 'blog' }
  if (path.startsWith('/sex-work-faq')) return { page: 'sex-work-faq' }
  if (path.startsWith('/about/beginnings')) return { page: 'beginnings' }
  const searchMatch = path.match(/^\/search\/([a-z0-9-]+)/)
  if (searchMatch) return { page: 'search', category: searchMatch[1] }
  if (path.startsWith('/search')) return { page: 'search' }
  if (path.startsWith('/support/new')) return { page: 'support' }
  if (path.startsWith('/support')) return { page: 'support-centre' }
  if (path.startsWith('/login')) return { page: 'login' }
  if (path.startsWith('/sign-up')) return { page: 'signup' }
  if (path.startsWith('/password')) return { page: 'password' }
  if (path.startsWith('/confirmation')) return { page: 'confirmation' }
  if (path.startsWith('/p/tryst-status')) return { page: 'status' }
  const docMatch = path.match(/^\/p\/([a-z0-9-]+)/)
  if (docMatch && docPages[docMatch[1]]) return { page: 'doc', docSlug: docMatch[1] }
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

function applyFilters(filters: Filters, source: Profile[]): Profile[] {
  const city = filters.city.trim().toLowerCase()
  let list = source.filter(profile => {
    if (city && !profile.city.toLowerCase().includes(city)) return false
    if (filters.category !== 'Any' && profile.category !== filters.category) return false
    if (filters.availability !== 'Any time' && profile.availability !== filters.availability) return false
    if (filters.travelling && !profile.travel) return false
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
          <a
            href="/login"
            onClick={event => {
              event.preventDefault()
              go('/login')
            }}
          >
            Log in
          </a>
          <span>or</span>
          <a
            href="/sign-up"
            onClick={event => {
              event.preventDefault()
              go('/sign-up')
            }}
          >
            Sign up
          </a>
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
          <img
            srcSet={`${heroArt} 1008w, ${heroArtWide} 2280w`}
            sizes="(max-width: 991px) 1008px, 2280px"
            src={heroArt}
            alt="Illustration of various sex workers embracing"
            className="w-100"
            fetchPriority="high"
          />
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
        <div className="filters-panel">
          <div className="filters-panel__inner">
            <label>
              Availability
              <select value={filters.availability} onChange={event => onChange({ availability: event.target.value })}>
                {availabilityOptions.map(option => (
                  <option key={option}>{option}</option>
                ))}
              </select>
            </label>
            <label>
              Category
              <select value={filters.category} onChange={event => onChange({ category: event.target.value, label: '' })}>
                {categoryOptions.map(option => (
                  <option key={option}>{option}</option>
                ))}
              </select>
            </label>
            <label>
              Sort by
              <select value={filters.sort} onChange={event => onChange({ sort: event.target.value })}>
                {sortOptions.map(option => (
                  <option key={option}>{option}</option>
                ))}
              </select>
            </label>
            <label className="filters-panel__check">
              <input
                type="checkbox"
                checked={filters.travelling}
                onChange={event => onChange({ travelling: event.target.checked })}
              />
              Touring / verified travel plans
            </label>
            <button type="button" className="filters-panel__reset" onClick={() => onChange(emptyFilters)}>
              Reset filters
            </button>
          </div>
        </div>
      )}
    </>
  )
}

/* ------------------------------------------------------------------ */
/* Profile card (node 1:101)                                           */
/* ------------------------------------------------------------------ */
/* ------------------------------------------------------------------ */
/* Respaldo de imagen                                                   */
/* ------------------------------------------------------------------ */
/* Las fotos remotas viven en el CDN de Tryst y pueden no cargar: red
   caída, hotlinking bloqueado o la URL caducada. Cuando eso pasa se
   cambia a la copia local en assets/people, para no dejar el hueco
   roto. Se marca el nodo para no reintentar en bucle. */
function photoFallback(profile: Profile) {
  return (event: SyntheticEvent<HTMLImageElement>) => {
    const el = event.currentTarget
    if (el.dataset.fallback === 'done') return
    el.dataset.fallback = 'done'
    el.src = localPhotoFor(profile)
  }
}


function Card({
  profile,
  saved,
  onToggleSave,
  onOpen,
}: {
  profile: Profile
  saved: boolean
  onToggleSave: () => void
  onOpen: () => void
}) {
  return (
    <article className="card">
      <a
        className="card__photo"
        href={`/profile/${profile.id}`}
        aria-label={`View ${profile.name}'s profile`}
        onClick={event => {
          event.preventDefault()
          onOpen()
        }}
      >
        <img src={photoFor(profile)} alt={`Photo of ${profile.name}`} loading="lazy" onError={photoFallback(profile)} />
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
          <span className="card__avail">
            <i className="card__dot" />
            {profile.availability}
          </span>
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
}: {
  profile: Profile
  saved: boolean
  onToggleSave: () => void
  onOpen: () => void
}) {
  return (
    <article className="rcard">
      <div className="rcard__media">
        <a
          href={`/profile/${profile.id}`}
          aria-label={`View ${profile.name}'s profile`}
          onClick={event => {
            event.preventDefault()
            onOpen()
          }}
        >
          <img src={photoFor(profile)} alt={`Photo of ${profile.name}`} loading="lazy" onError={photoFallback(profile)} />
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
  const items: number[] = [1]
  for (let n = page + 1; n <= page + 5 && n < pages; n += 1) items.push(n)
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
  title: _title,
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
}: {
  title: string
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
}) {
  return (
    <>
      <section className="rlist">
        <div className="rlist__head">
          <div className="rlist__head-inner">
            <h1 className="pagination-summary">Search for providers</h1>
            <p className="pagination-summary__count">Found <strong>{total}</strong> profiles</p>
          </div>
        </div>

        <SearchBar filters={filters} onChange={onChange} onSubmit={onSubmit} />

        <div className="rlist__count">
          <p>
            Listing <strong>{total}</strong> profiles, page <strong>{page} of {Math.max(pages, 1)}</strong>
          </p>
        </div>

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
                <PagerDropdown page={page} pages={pages} onPage={onPage} />
                <button
                  type="button"
                  className="pager-pill pager-pill--next"
                  disabled={page >= pages}
                  onClick={() => onPage(page + 1)}
                >
                  Next ›
                </button>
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
                    />
                  </div>
                ))}
              </div>
            </div>
            <div className="rlist__pager">
              <div className="rlist__pager-inner">
                <PagerDropdown page={page} pages={pages} onPage={onPage} />
                <button
                  type="button"
                  className="pager-pill pager-pill--next"
                  disabled={page >= pages}
                  onClick={() => onPage(page + 1)}
                >
                  Next ›
                </button>
              </div>
            </div>
          </>
        )}
      </section>

      <Browse onPick={onPick} />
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
                <L to="/blog/client-resources">Client Guide</L> to help ensure everything runs smoothly. Here are a few quick tips about what to expect!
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
                who they are can be found in our <L to="/sex-work-faq">sex worker resources section</L>. Below we have put together a few simple ways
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
/* Navegación para los enlaces que viven dentro de los textos. El
   componente L está muy abajo en el árbol y no recibe `go` por props,
   así que App deja aquí su función al montarse. Sin destino, L sigue
   siendo un subrayado que no lleva a ninguna parte: así quedan las
   referencias a sitios de fuera, cuyas URLs el Figma no trae. */
let navigate: (path: string) => void = () => {}

function setNavigate(fn: (path: string) => void) {
  navigate = fn
}

function L({ children, to }: { children: ReactNode; to?: string }) {
  return (
    <a
      href={to ?? '#demo'}
      className="inline-link"
      onClick={event => {
        event.preventDefault()
        event.stopPropagation()
        if (to) navigate(to)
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
  language,
  onChangeLanguage,
  onCity,
  compact = false,
}: {
  go: (path: string) => void
  gender: string
  onChangeGender: () => void
  language: string
  onChangeLanguage: () => void
  onCity: (city: string) => void
  compact?: boolean
}) {
  const linkTarget: Record<string, string> = {
    Home: '/',
    'Sign Up': '/sign-up',
    Login: '/login',
    Locations: '/p/locations',
    'All Escorts': '/search',
    Blog: '/blog',
    'Sex Work FAQ': '/sex-work-faq',
    About: '/about/beginnings',
    /* páginas de texto portadas del Figma */
    'Legal Notices': '/p/legal-notices',
    'Memberships & Pricing': '/p/memberships',
    'Tryst.link FAQ': '/p/tryst-faq',
    'TLC Donation Matching': '/p/tlc-donation',
    'Escort Terms': '/p/escort-terms',
    Privacy: '/p/privacy',
    Terms: '/p/terms',
    'Anti-Exploitation Policy': '/p/anti-exploitation',
    Social: '/p/social',
    'Tryst Status': '/p/tryst-status',
    'Help / Support': '/support',
    /* sin pantalla propia en el Figma: van a la más cercana que sí existe */
    'Backpage Alternatives': '/blog/backpage-alternatives',
    Resources: '/blog/sex-work-resources',
    '#AcceptanceMatters': '/acceptance-matters',
  }

  return (
    <footer className={`footer${compact ? ' footer--compact' : ''}`}>
      <div className="footer__inner">
        <div className="footer__top">
          <div className="footer__brand">
            <div className="footer__logos">
              {SHOW_PLACEHOLDER_LOGOS && <img src={icons.logoBig} alt="Tryst.link" />}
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
                <strong>Language</strong>: {language}
                <button type="button" className="footer__change" onClick={onChangeLanguage}>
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
                  {group.items.map(item => (
                    <li key={item}>
                      <a
                        href={linkTarget[item] ?? '#'}
                        onClick={event => {
                          event.preventDefault()
                          if (linkTarget[item]) go(linkTarget[item])
                        }}
                      >
                        {item}
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
        </div>

        {!compact && (
        <div className="footer__cities">
          {footerCities.map(city => {
            /* "Melbourne escorts" -> busca en Melbourne. Antes los once
               llevaban al mismo listado sin filtrar; y una ciudad sin
               nadie se queda en texto, para no dejar al cliente delante
               de una búsqueda vacía. */
            const place = city.replace(/ escorts$/i, '')
            if (!hasProfilesIn(place)) {
              return (
                <span className="footer__city--empty" key={city}>
                  {city}
                </span>
              )
            }
            return (
              <a
                key={city}
                href="/search"
                onClick={event => {
                  event.preventDefault()
                  onCity(place)
                }}
              >
                {city}
              </a>
            )
          })}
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
  const hasSchedule = Boolean(profile.weeklyAvailability)
  const categoryToGender: Record<string, string> = { Escort: 'Woman', Massage: 'Woman', BDSM: 'Woman' }
  const displayGender = profile.gender || categoryToGender[profile.category] || 'Woman'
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
        {/* el fondo va desenfocado, así que usa siempre la copia local:
            un background de CSS no avisa si la imagen remota falla */}
        <div className="profile__hero-bg" style={{ backgroundImage: `url(${localPhotoFor(profile)})` }} />
        <img className="profile__hero-img" src={mainPhoto} alt={profile.name} onError={photoFallback(profile)} />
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
          <button type="button" className="profile__fav-btn" onClick={onToggleSave}>
            {saved ? '★' : '☆'} Favourite
          </button>
        </div>
      </div>

      <div className="profile__inner">
        {/* Name + bio + sidebar */}
        <div className="profile__info-layout">
          <div className="profile__bio-col">
            <h1 className="profile__name">{profile.name}</h1>
            {profile.tagline && <p className="profile__tagline-red">{profile.tagline}</p>}
            {profile.pronouns && <div className="profile__pronouns"><span className="profile__pronouns-badge">{profile.pronouns}</span> <span className="profile__pronouns-help" title="Pronouns">?</span></div>}
            <div className="profile__body">{profile.description}</div>
          </div>
          <div className="profile__sidebar">
            <span className="profile__badge profile__badge--active"><span className="profile__badge-dot" /> Last active {displayLastActive.toLowerCase()}</span>
            {displayLocations.map(loc => (
              <button key={loc} type="button" className="profile__badge" onClick={demo(loc)}>
                <span className="profile__badge-icon">&#8962;</span> {loc}
              </button>
            ))}
            <span className="profile__badge"><span className="profile__badge-icon">&#9792;</span> {displayGender}</span>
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
                <img src={galleryUrls ? galleryUrls[i] : mainPhoto} alt={`${profile.name} photo ${i + 1}`} onError={photoFallback(profile)} />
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
              {profile.height && <div><h4>Height</h4><p>{profile.height}</p></div>}
              {profile.cupSize && <div><h4>Cup Size</h4><p>{profile.cupSize}</p></div>}
              {profile.hairColour && <div><h4>Hair Colour</h4><p>{profile.hairColour}</p></div>}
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
              /* Sin horario semanal no se sabe nada de ese día, así que
                 no se afirma ni que esté libre ni que no lo esté: se
                 invita a preguntar. Marcar los siete días como
                 "Unavailable" contradecía el distintivo "Available" que
                 la misma ficha muestra arriba. */
              const slot = profile.weeklyAvailability?.[day] ?? (hasSchedule ? 'Unavailable' : 'Enquire')
              return (
                <div className="profile__avail-day" key={day}>
                  <h4>{day}</h4>
                  <span
                    className={`profile__avail-slot${
                      slot === 'Unavailable' ? ' profile__avail-slot--off' : ''
                    }${slot === 'Enquire' ? ' profile__avail-slot--unknown' : ''}`}
                  >
                    {slot}
                  </span>
                </div>
              )
            })}
          </div>
        </div>

        {/* Rates */}
        {(profile.incallRates || profile.outcallRates || profile.price) && (
          <div className="profile__rates-layout" id="profile-rates">
            <div className="profile__rate-card">
              <h3>Incall</h3>
              {profile.incallRates ? profile.incallRates.map(r => (
                <div className="profile__rate-line" key={r.duration}><strong>{r.duration}</strong><strong>{r.price}</strong></div>
              )) : profile.price && <div className="profile__rate-line"><strong>1 hour</strong><strong>{profile.price}</strong></div>}
            </div>
            <div className="profile__rate-card">
              <h3>Outcall</h3>
              {profile.outcallRates ? profile.outcallRates.map(r => (
                <div className="profile__rate-line" key={r.duration}><strong>{r.duration}</strong><strong>{r.price}</strong></div>
              )) : <div className="profile__rate-line"><span>Contact for rates</span></div>}
            </div>
          </div>
        )}

        {/* Tour Schedule: nodes 31:7808 … 31:24121 del Figma */}
        {fullProfileById[profile.id]?.tour.length ? (
          <div className="profile__tour">
            <h2>Tour Schedule</h2>
            <div className="profile__tour-list">
              {fullProfileById[profile.id].tour.map(t => (
                <div className="profile__tour-stop" key={t.city + t.dates}>
                  <div className="profile__tour-head">
                    <span className="profile__tour-city">{t.city}</span>
                    <strong className="profile__tour-dates">{t.dates}</strong>
                  </div>
                  {t.note && <p className="profile__tour-note">{t.note}</p>}
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {/* Políticas: nodes 31:7808 … 31:24121 del Figma */}
        {fullProfileById[profile.id]?.policies.length ? (
          <div className="profile__policies">
            <h2>Policies</h2>
            <div className="profile__policies-grid">
              {fullProfileById[profile.id].policies.map(x => (
                <div className="profile__policy" key={x.k}>
                  <h3>{x.k}</h3>
                  <p>{x.v}</p>
                </div>
              ))}
            </div>
          </div>
        ) : null}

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

      {/* Similar profiles */}
      <div className="profile__section-header">
        <div className="profile__section-header-inner">
          <h2>Similar profiles</h2>
        </div>
      </div>
      <div className="profile__dark-band">
        <div className="profile__dark-band-inner">
          <div className="profile__grid">
            {allProfiles
              .filter(p => p.id !== profile.id && p.category === profile.category)
              .slice(0, 12)
              .map(p => (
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

      {/* Recommended for you */}
      <div className="profile__section-header">
        <div className="profile__section-header-inner">
          <h2>Recommended for you</h2>
        </div>
      </div>
      <div className="profile__dark-band">
        <div className="profile__dark-band-inner">
          <div className="profile__grid">
            {allProfiles
              .filter(p => p.id !== profile.id)
              .slice(0, 12)
              .map(p => (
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
  children,
}: {
  active: string
  go: (path: string) => void
  intro?: { title: string; body: string }
  posts: BlogCard[]
  onNotice: (m: string) => void
  /* cuando se pasa, sustituye a la rejilla de fichas: lo usan los
     artículos largos, que comparten cabecera y pie con el blog */
  children?: ReactNode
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

        {children}
        {!children && (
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
        )}

        {!children && (
        <div className="blog__more">
          <button type="button" onClick={() => onNotice('Demo: the archive only contains the first page of articles.')}>
            More Posts
          </button>
        </div>
        )}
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
              new, reliable, and better <L to="/search">Backpage alternative</L>, so we stepped in.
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
const ticketTips = [
  ['Select an enquiry type that most closely relates to your request', ', so we know where to direct it. For example, trouble logging in? Select “Recover access to my account.”'],
  ['Don’t send more than one ticket for the same issue', '—this will automatically push your enquiry to the back of the queue and slow down response times.'],
  ['Remember that you’re messaging a person.', ' We welcome constructive criticism, but abusive messages won’t be responded to and may result in your account being suspended.'],
]

const enquiryTypes = ['Account Access', 'Billing', 'Profile & Listings', 'Report a problem', 'Something else']

function SupportTicketPage({ go, onNotice }: { go: (path: string) => void; onNotice: (m: string) => void }) {
  const [form, setForm] = useState({ name: '', email: '', enquiry: 'Account Access' })
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)
  const set = (key: keyof typeof form) => (event: { target: { value: string } }) =>
    setForm(current => ({ ...current, [key]: event.target.value }))

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (form.name.trim().length < 2) return setError('Escribe el nombre con el que quieres que te llamemos.')
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email)) return setError('Introduce un correo electrónico válido.')
    setError('')
    setDone(true)
    onNotice('Demostración: el ticket no se envía a ningún sitio.')
  }

  return (
    <section className="ticket">
      <div className="ticket__inner">
        <h1>Raise a new support ticket</h1>
        <div className="ticket__intro">
          <p>
            Check out our <L to="/support">Support Centre</L> for step-by-step guides and answers to common questions, or{' '}
            <L to="/p/tryst-status">Current Tryst Status</L> for some information on wait times and outages.
          </p>
          <p>
            <strong>We are a small, Australia-based team—but we promise we&rsquo;ll get back to you!</strong> See our{' '}
            <L to="/p/tryst-status">processing time guide</L> to find out when you can expect a reply.
          </p>
          <p>To get the quickest possible response:</p>
        </div>

        <div className="ticket__panel">
          <ul className="ticket__tips">
            {ticketTips.map(([bold, rest]) => (
              <li key={bold}>
                <img src={icons.info} width={16} height={16} alt="" />
                <span>
                  <strong>{bold}</strong>
                  {rest}
                </span>
              </li>
            ))}
          </ul>
        </div>

        {done ? (
          <div className="auth__done">
            <strong>Ticket creado (demostración)</strong>
            <span>No se ha enviado ni guardado ninguna información.</span>
            <button type="button" className="hc-btn" onClick={() => go('/login')}>
              Volver al acceso
            </button>
          </div>
        ) : (
          <form className="ticket__form" onSubmit={submit} noValidate>
            <div className="field">
              <label htmlFor="tk-name">Name</label>
              <input id="tk-name" type="text" value={form.name} onChange={set('name')} />
              <p className="field__note">Let us know the name you want to be addressed by. This can be your working name!</p>
            </div>
            <div className="field field--gap">
              <label htmlFor="tk-email">Email</label>
              <input id="tk-email" type="email" value={form.email} onChange={set('email')} autoComplete="email" />
              <p className="field__note">Use your actual email address, support tickets from fake addresses will be ignored.</p>
            </div>
            <div className="field field--gap">
              <label htmlFor="tk-type">Type of enquiry</label>
              <select id="tk-type" className="ticket__select" value={form.enquiry} onChange={set('enquiry')}>
                {enquiryTypes.map(option => (
                  <option key={option}>{option}</option>
                ))}
              </select>
            </div>

            {form.enquiry === 'Account Access' && (
              <div className="ticket__panel ticket__panel--gap">
                <p>If you&rsquo;re unable to access your account, we can help.</p>
                <p className="ticket__p--gap">
                  The fastest option is recovering access yourself, where possible. Please check our guides before making a
                  request:
                </p>
                <ul className="ticket__links">
                  <li><L>Someone else has accessed my account</L></li>
                  <li><L>I&rsquo;ve lost access to my 2-step login device and can&rsquo;t log in</L></li>
                  <li><L>I am a client and I have lost access to my account</L></li>
                </ul>
              </div>
            )}

            <div className="ticket__panel ticket__panel--gap ticket__panel--center">
              <div className="ticket__media" aria-hidden="true" />
              <p className="ticket__h">Still can&rsquo;t log in?</p>
              <p>Let us know what kind of account you&rsquo;re recovering so we can point you in the right direction.</p>
              <div className="ticket__choices">
                <button type="button" className="hc-btn hc-btn--primary hc-btn--lg" onClick={() => go('/sign-up')}>
                  I am a provider
                </button>
                <button type="button" className="hc-btn hc-btn--primary hc-btn--lg" onClick={() => go('/sign-up')}>
                  I am a client
                </button>
              </div>
            </div>

            {error && <p className="auth__error">{error}</p>}
            <div className="ticket__submit">
              <button type="submit" className="hc-btn hc-btn--primary">
                Send ticket
              </button>
            </div>
          </form>
        )}
      </div>
    </section>
  )
}


/* ------------------------------------------------------------------ */
/* Tryst Status (node 32:2)                                             */
/* ------------------------------------------------------------------ */
/* Pantalla con piel propia: no lleva la cabecera ni el pie del sitio,
   sino los de status.tryst.link — fondo gris claro, tarjetas blancas
   y distintivos verdes. */
const statusServices = [
  { name: 'Main website', note: 'All systems operational' },
  { name: 'Cryptocurrency', note: 'Bitcoin payment maintenance' },
  { name: 'Payment processing', note: 'All systems operational' },
]

function StatusTick() {
  return (
    <svg className="st__tick" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
      <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="2" />
      <path d="M8 12.4l2.6 2.6L16 9.6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function StatusPage({ go, onNotice }: { go: (path: string) => void; onNotice: (m: string) => void }) {
  return (
    <div className="st">
      <header className="st__header">
        <div className="st__header-inner">
          <button type="button" className="st__logo" onClick={() => go('/')} aria-label="Tryst.link">
            <img src={icons.logo} alt="Tryst.link" />
          </button>
          <div className="st__header-right">
            <button
              type="button"
              className="st__theme"
              aria-label="Toggle dark mode"
              onClick={() => onNotice('Demostración: el modo oscuro no está conectado.')}
            >
              <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">
                <circle cx="10" cy="10" r="4" fill="none" stroke="currentColor" strokeWidth="1.6" />
                {[0, 45, 90, 135, 180, 225, 270, 315].map(a => (
                  <line
                    key={a}
                    x1={10 + 6.4 * Math.cos((a * Math.PI) / 180)}
                    y1={10 + 6.4 * Math.sin((a * Math.PI) / 180)}
                    x2={10 + 8.4 * Math.cos((a * Math.PI) / 180)}
                    y2={10 + 8.4 * Math.sin((a * Math.PI) / 180)}
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                  />
                ))}
              </svg>
            </button>
            <button type="button" className="st__back" onClick={() => go('/')}>
              Back to Tryst
            </button>
          </div>
        </div>
      </header>

      <main className="st__main">
        <div className="st__container">
          <h1 className="st__h1">Current Tryst status</h1>

          {/* Platform services: node 32:37 */}
          <section className="st__card">
            <h2>Platform services</h2>
            <div className="st__banner">
              <StatusTick />
              Operational
            </div>
            <div className="st__rows">
              {statusServices.map(x => (
                <div className="st__row" key={x.name}>
                  <div>
                    <h3>{x.name}</h3>
                    <p>{x.note}</p>
                  </div>
                  <span className="st__pill">Operational</span>
                </div>
              ))}
            </div>
            <button type="button" className="st__link" onClick={() => onNotice('Demostración: el histórico de incidencias no está en el diseño.')}>
              View incident history <span aria-hidden="true">→</span>
            </button>
          </section>

          {/* Wait times: node 32:88 */}
          <section className="st__card">
            <h2>Wait times</h2>
            <div className="st__banner">
              <StatusTick />
              Normal wait times
            </div>
            <div className="st__wait-head">
              <h3>New profile approval</h3>
              <span className="st__pill">Normal wait times</span>
            </div>
            <div className="st__note">
              <p>
                The median wait time for new profile approval is currently <strong>3 days</strong>.
              </p>
              <p className="st__spacer" aria-hidden="true" />
              <p className="st__note-em">
                Due to public holidays across the December period, we are working with a smaller support team. You may
                experience delays between Dec 19th and Jan 6th.
              </p>
              <p className="st__note-em">
                Need to get online soon? We recommend you submit your profile before the 19th December.
              </p>
              <p className="st__meta">
                Last updated: <time>December 14, 2026 • 8:00 AM GMT-4</time> • Average wait: 3 days
              </p>
            </div>
            <button type="button" className="st__link" onClick={() => go('/support/new')}>
              View support history <span aria-hidden="true">→</span>
            </button>
          </section>
        </div>
      </main>

      <footer className="st__footer">
        <div className="st__footer-inner">
          <button type="button" className="st__logo" onClick={() => go('/')} aria-label="Tryst.link">
            <img src={icons.logo} alt="Tryst.link" />
          </button>
          <button type="button" className="st__foot-link" onClick={() => go('/support')}>
            Help / Support
          </button>
          <div className="st__social">
            {['Instagram', 'X', 'X', 'Bluesky', 'Campsite'].map((n, i) => (
              <button
                key={n + i}
                type="button"
                className="st__social-dot"
                aria-label={n}
                onClick={() => go('/p/social')}
              />
            ))}
          </div>
        </div>
        <p className="st__copy">© 2018-2026 AssemblyFour</p>
      </footer>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Support Centre (node 2:2)                                            */
/* ------------------------------------------------------------------ */
/* Otra piel más: el centro de ayuda vive aparte del sitio, con su
   propia cabecera y su propio pie, igual que Tryst Status. */
const kbTopics = ['Providers', 'Clients', 'FAQ', 'Account Security']

function SupportCentrePage({ go, onNotice }: { go: (path: string) => void; onNotice: (m: string) => void }) {
  const [query, setQuery] = useState('')

  return (
    <div className="kb">
      <header className="kb__header">
        <div className="kb__bar">
          <button type="button" className="kb__logo" onClick={() => go('/')} aria-label="Tryst.link">
            <img src={icons.logoBig} alt="Tryst.link" />
          </button>
          <nav className="kb__nav">
            <button type="button" onClick={() => go('/')}>
              Back to Tryst.link
            </button>
            <button type="button" onClick={() => go('/support')}>
              Support Centre Home
            </button>
            <button type="button" onClick={() => go('/support/new')}>
              Ask for help
            </button>
          </nav>
        </div>
        <div className="kb__search-wrap">
          <form
            className="kb__search"
            onSubmit={event => {
              event.preventDefault()
              onNotice(
                query.trim()
                  ? `Demostración: no hay buscador de ayuda detrás de “${query.trim()}”.`
                  : 'Escribe algo para buscar.',
              )
            }}
          >
            <label className="sr-only" htmlFor="kb-q">
              How can we help you?
            </label>
            <input
              id="kb-q"
              type="search"
              placeholder="How can we help you? Search for an answer or a topic..."
              value={query}
              onChange={event => setQuery(event.target.value)}
            />
          </form>
        </div>
      </header>

      <main className="kb__main">
        <div className="kb__topics">
          {kbTopics.map(t => (
            <button
              type="button"
              className="kb__topic"
              key={t}
              onClick={() => onNotice(`Demostración: la sección “${t}” no está en el diseño.`)}
            >
              {/* en el archivo hay un icono aquí arriba que la captura
                  de html.to.design no trajo */}
              <span className="kb__topic-icon" aria-hidden="true" />
              <span className="kb__topic-name">{t}</span>
            </button>
          ))}
        </div>
      </main>

      <footer className="kb__footer">
        <div className="kb__footer-inner">
          <span className="kb__copy">© Assembly Four</span>
          <nav className="kb__foot-nav">
            <button type="button" onClick={() => go('/')}>
              Tryst.link
            </button>
            <button type="button" onClick={() => go('/support')}>
              Support Centre
            </button>
            <button type="button" onClick={() => go('/support/new')}>
              Ask for help
            </button>
          </nav>
          <span className="kb__lang">English (United Kingdom)</span>
        </div>
      </footer>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Artículos largos del blog (nodes 35:2 y 35:790)                      */
/* ------------------------------------------------------------------ */
/* El Figma marca trozos subrayados dentro del texto pero no trae su
   destino, así que se pintan subrayados y no navegan, igual que el
   resto de referencias externas del sitio. */
function articleParts(b: Extract<ArticleBlock, { k: 'h2' | 'h3' | 'p' | 'li' }>) {
  return b.parts.map((p, i) =>
    p.link ? (
      <span className="art__link" key={i}>
        {p.t}
      </span>
    ) : (
      <span key={i}>{p.t}</span>
    ),
  )
}

function ArticlePage({ article, go, onNotice }: { article: Article; go: (path: string) => void; onNotice: (m: string) => void }) {
  const cuerpo: ArticleBlock[] = article.blocks
  const portada = articleImage(`hero-${article.slug.split('-')[0]}.png`)
  const salida: ReactNode[] = []
  let lista: ReactNode[] = []

  const cerrarLista = (clave: string) => {
    if (lista.length === 0) return
    salida.push(
      <ul className="art__list" key={`ul-${clave}`}>
        {lista}
      </ul>,
    )
    lista = []
  }

  cuerpo.forEach((b, i) => {
    if (b.k === 'li') {
      lista.push(<li key={i}>{articleParts(b)}</li>)
      return
    }
    cerrarLista(String(i))
    if (b.k === 'hr') salida.push(<hr className="art__rule" key={i} />)
    else if (b.k === 'img') {
      const src = articleImage(b.src)
      if (src) salida.push(<img className="art__img" src={src} alt="" loading="lazy" key={i} />)
    } else if (b.k === 'h2') salida.push(<h2 key={i}>{articleParts(b)}</h2>)
    else if (b.k === 'h3') salida.push(<h3 key={i}>{articleParts(b)}</h3>)
    else salida.push(<p key={i}>{articleParts(b)}</p>)
  })
  cerrarLista('fin')

  return (
    <BlogShell active="articles" go={go} posts={[]} onNotice={onNotice}>
      {/* cabecera del artículo: node 35:64 */}
      <div className="art__hero">
        <div className="art__hero-media">
          {portada ? <img src={portada} alt="" /> : null}
        </div>
        <div className="art__hero-title">
          <h1>{article.title}</h1>
        </div>
      </div>
      <article className="art">{salida}</article>
    </BlogShell>
  )
}

/* ------------------------------------------------------------------ */
/* Página en construcción (node 35:3028)                                */
/* ------------------------------------------------------------------ */
/* Preferencias e idioma (nodes 37:4981 y 37:7002)                      */
/* ------------------------------------------------------------------ */
/* Los dos "Change" del pie. Comparten tarjeta, pie y botones; cambia
   lo de en medio: casillas en uno, opciones excluyentes en el otro. */
const iAmOptions = ['Male', 'Female', 'Non-binary', 'A couple', 'Rather not say']
const languageOptions = ['English (International)', 'English (US)']

function DialogShell({
  title,
  onClose,
  onSubmit,
  children,
}: {
  title: string
  onClose: () => void
  onSubmit: () => void
  children: ReactNode
}) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="prefs" role="dialog" aria-modal="true" aria-label={title}>
      {/* el node 37:4988 es una zona de cierre que cubre la cabecera */}
      <button type="button" className="prefs__scrim" aria-label="Close" onClick={onClose} />
      <div className="prefs__card">
        <h2 className="prefs__title">{title}</h2>
        <form
          className="prefs__form"
          onSubmit={event => {
            event.preventDefault()
            onSubmit()
          }}
        >
          {children}
          <div className="prefs__foot">
            <button type="button" className="prefs__close" onClick={onClose}>
              Close
            </button>
            <button type="submit" className="prefs__set">
              Set Preferences
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function PreferencesDialog({
  lookingFor,
  onClose,
  onSave,
}: {
  lookingFor: string[]
  onClose: () => void
  onSave: (next: string[]) => void
}) {
  const [iAm, setIAm] = useState<string[]>([])
  const [want, setWant] = useState<string[]>(lookingFor.length > 0 ? lookingFor : ['Female'])

  const alternar = (lista: string[], set: (v: string[]) => void, valor: string) =>
    set(lista.includes(valor) ? lista.filter(x => x !== valor) : [...lista, valor])

  return (
    <DialogShell title="Select Preferences" onClose={onClose} onSubmit={() => onSave(want)}>
      <div className="prefs__cols">
        <fieldset className="prefs__col">
          <legend>I am</legend>
          {iAmOptions.map(o => (
            <label className="prefs__row" key={o}>
              <input type="checkbox" checked={iAm.includes(o)} onChange={() => alternar(iAm, setIAm, o)} />
              <span>{o}</span>
            </label>
          ))}
        </fieldset>
        <fieldset className="prefs__col">
          <legend>Looking for</legend>
          {genderOptions.map(o => (
            <label className="prefs__row" key={o}>
              <input type="checkbox" checked={want.includes(o)} onChange={() => alternar(want, setWant, o)} />
              <span>{o}</span>
            </label>
          ))}
        </fieldset>
      </div>
    </DialogShell>
  )
}

function LanguageDialog({
  language,
  onClose,
  onSave,
}: {
  language: string
  onClose: () => void
  onSave: (next: string) => void
}) {
  const [pick, setPick] = useState(language)
  return (
    <DialogShell title="Change Language" onClose={onClose} onSubmit={() => onSave(pick)}>
      <div className="prefs__cols prefs__cols--one">
        <fieldset className="prefs__col">
          <legend className="sr-only">Language</legend>
          {languageOptions.map(o => (
            <label className="prefs__row" key={o}>
              <input type="radio" name="tryst-lang" checked={pick === o} onChange={() => setPick(o)} />
              <span>{o}</span>
            </label>
          ))}
        </fieldset>
      </div>
    </DialogShell>
  )
}

/* ------------------------------------------------------------------ */
/* El propio sitio devuelve este error de WordPress en las secciones
   que aún no existen, y así está capturado en el Figma. */
function CriticalErrorPage() {
  return (
    <div className="wperr">
      <div className="wperr__card">
        <p>There has been a critical error on this website.</p>
        <p className="wperr__link">Learn more about troubleshooting WordPress.</p>
      </div>
    </div>
  )
}

/* Páginas de texto (Legal Notices, Terms, Privacy…)                    */
/* Plantilla tomada del node 2:2410: banda tintada con el título y una  */
/* columna de 850 px con el cuerpo.                                     */
/* ------------------------------------------------------------------ */
function docText(block: DocBlock) {
  if (!block.link || !block.t.includes(block.link)) return block.t
  const [before, ...rest] = block.t.split(block.link)
  return (
    <>
      {before}
      <L>{block.link}</L>
      {rest.join(block.link)}
    </>
  )
}

/* ------------------------------------------------------------------ */
/* Acceso (node 1:4036)                                                 */
/* ------------------------------------------------------------------ */
function LoginPage({ go, onNotice }: { go: (path: string) => void; onNotice: (m: string) => void }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [code, setCode] = useState('')
  const [remember, setRemember] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return setError('Introduce un correo electrónico válido.')
    if (password.length < 8) return setError('La contraseña debe tener al menos 8 caracteres.')
    if (code.trim().length < 4) return setError('Escribe los caracteres que aparecen en el recuadro azul.')
    setError('')
    setDone(true)
    onNotice('Demostración: el formulario no envía ni almacena ningún dato.')
  }

  return (
    <section className="auth">
      <div className="auth__inner">
        <div className="auth__col">
          <h1 className="auth__h1">Log in</h1>
          {done ? (
            <div className="auth__done">
              <strong>Sesión iniciada (demostración)</strong>
              <span>No se ha enviado ni guardado ninguna información.</span>
            </div>
          ) : (
            <form className="auth__form" onSubmit={submit} noValidate>
              <div className="field">
                <label htmlFor="login-email">Email address</label>
                <input id="login-email" type="email" value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" />
              </div>
              <div className="field field--gap">
                <label htmlFor="login-password">Password</label>
                <input
                  id="login-password"
                  type="password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  autoComplete="current-password"
                />
              </div>
              <div className="field field--gap">
                <label htmlFor="login-code">
                  <span className="field__star">*</span> Please enter the characters shown inside the blue box
                </label>
                <img className="field__captcha" src={icons.captcha} width={154} height={54} alt="" />
                <input id="login-code" className="field__short" type="text" value={code} onChange={e => setCode(e.target.value)} />
              </div>
              <label className="checkline">
                <input type="checkbox" checked={remember} onChange={e => setRemember(e.target.checked)} />
                Remember me for 14 days
              </label>
              {error && <p className="auth__error">{error}</p>}
              <div className="auth__submitRow">
                <button type="submit" className="hc-btn hc-btn--primary">
                  Log in
                </button>
              </div>
            </form>
          )}
          <div className="auth__helpers">
            <button type="button" className="hc-btn" onClick={() => go('/password/new')}>
              Forgot your password?
            </button>
            <button type="button" className="hc-btn" onClick={() => go('/confirmation/new')}>
              Didn&rsquo;t receive confirmation instructions?
            </button>
            <button type="button" className="hc-btn" onClick={() => go('/support/new')}>
              I need help recovering access to my account
            </button>
          </div>
        </div>

        <div className="auth__col">
          <h2 className="auth__h2">Sign up</h2>
          <p className="auth__p">
            Tryst.link is one of the fastest-growing escort platforms in the world. Built by the same team behind{' '}
            <a href="#switter" className="inline-link" onClick={e => e.preventDefault()}>Switter</a>!
          </p>
          <p className="auth__p auth__p--tight">Please select which type of account you&rsquo;d like to sign up for:</p>
          <div className="auth__choices">
            <button type="button" className="hc-btn" onClick={() => go('/sign-up')}>
              I am a provider
            </button>
            <button type="button" className="hc-btn" onClick={() => go('/sign-up')}>
              I am a client
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* Restablecer contraseña (node 24:2)                                   */
/* ------------------------------------------------------------------ */
function PasswordResetPage({ onNotice }: { onNotice: (m: string) => void }) {
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return setError('Introduce un correo electrónico válido.')
    setError('')
    setDone(true)
    onNotice('Demostración: no se envía ningún correo.')
  }

  return (
    <section className="pwreset">
      <div className="pwreset__form">
        <h1>Password reset</h1>
        <div className="pwreset__row">
          <div className="pwreset__col">
            <p className="pwreset__lead">If you have forgotten your password, you can request a password reset:</p>
            {done ? (
              <div className="auth__done">
                <strong>Instrucciones enviadas (demostración)</strong>
                <span>No se ha enviado ni guardado ninguna información.</span>
              </div>
            ) : (
              <form onSubmit={submit} noValidate>
                <div className="field pwreset__field">
                  <label htmlFor="pw-email">Email address</label>
                  <input id="pw-email" type="email" value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" />
                </div>
                {error && <p className="auth__error">{error}</p>}
                <div className="pwreset__actions">
                  <button type="submit" className="hc-btn hc-btn--primary pwreset__submit">
                    Send me reset password instructions
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* Ayuda con el correo de confirmación (node 24:150)                    */
/* ------------------------------------------------------------------ */
function ConfirmationHelpPage({ go, onNotice }: { go: (path: string) => void; onNotice: (m: string) => void }) {
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return setError('Introduce un correo electrónico válido.')
    setError('')
    setDone(true)
    onNotice('Demostración: no se reenvía ningún correo.')
  }

  return (
    <section className="confirm">
      <div className="confirm__inner">
        <div className="confirm__logo" aria-hidden="true" />
        <h1>Email confirmation help</h1>
        <p className="confirm__p">If you didn&rsquo;t receive the confirmation email, it could be:</p>
        <ul className="confirm__list">
          <li>Because it was typed incorrectly or;</li>
          <li>Your email provider blocks emails from certain services.</li>
        </ul>
        <p className="confirm__p confirm__p--gap">
          If you did receive the email and the link has expired, use the button below to receive a new link.
        </p>

        {done ? (
          <div className="auth__done">
            <strong>Correo reenviado (demostración)</strong>
            <span>No se ha enviado ni guardado ninguna información.</span>
          </div>
        ) : (
          <form className="confirm__form" onSubmit={submit} noValidate>
            <div className="field confirm__field">
              <label htmlFor="cf-email">Email address</label>
              <input id="cf-email" type="email" value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" />
            </div>
            {error && <p className="auth__error">{error}</p>}
            <div className="confirm__actions">
              <button type="submit" className="hc-btn hc-btn--primary">
                Re-send confirmation email
              </button>
            </div>
          </form>
        )}

        <div className="confirm__alt">
          <button type="button" className="hc-btn" onClick={() => go('/sign-up')}>
            Sign up with a different email address
          </button>
        </div>
      </div>
    </section>
  )
}


/* ------------------------------------------------------------------ */
/* Registro (node 1:5948)                                               */
/* ------------------------------------------------------------------ */
const policies = [
  'You must be over the age of 18 and the age of majority in your jurisdiction to use Tryst.link.',
  'You must adhere to your local laws and agree not to offer any services that are prohibited in that jurisdiction.',
  'You must be creating an account of your own free will, free of any outside pressure, and that account must remain in your control only.',
  'You must provide valid identification to verify your age before you can create a profile.',
  'You must have your own contact details that you do not share with any other worker or business.',
  'Your photos must be of you and of a high quality. This doesn’t mean they need to be professionally taken but they must be high resolution.',
  'You must have the rights to use all photos you upload and they must be an accurate representation of yourself.',
  'Tryst reserves the right to refuse advertising at our discretion as we endeavour to maintain a high standard of quality, image representation and integrity.',
  'By signing up to Tryst.link you agree that you are doing so of your own free will, free of outside pressure, and that you have read and agreed to our Advertising Policy, Terms of Service, Code of Conduct, and Privacy Policy.',
]

function SignUpPage({ go, onNotice }: { go: (path: string) => void; onNotice: (m: string) => void }) {
  const [form, setForm] = useState({ name: '', email: '', password: '', repeat: '' })
  const [agree, setAgree] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)
  const set = (key: keyof typeof form) => (event: { target: { value: string } }) =>
    setForm(current => ({ ...current, [key]: event.target.value }))

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (form.name.trim().length < 2) return setError('Escribe tu nombre de trabajo.')
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email)) return setError('Introduce un correo electrónico válido.')
    if (form.password.length < 8) return setError('La contraseña debe tener al menos 8 caracteres.')
    if (form.password !== form.repeat) return setError('Las contraseñas no coinciden.')
    if (!agree) return setError('Debes aceptar las políticas de la plataforma.')
    setError('')
    setDone(true)
    onNotice('Demostración: el formulario no envía ni almacena ningún dato.')
  }

  return (
    <section className="join">
      <div className="join__hero">
        <img src={icons.joinHero} width={126.805} height={118} alt="" />
        <h1>Join Tryst.link</h1>
      </div>

      <div className="join__panel">
        <h2>Policies</h2>
        <p className="join__lead">
          Welcome to Tryst.link, home of the independent escort! We&rsquo;re excited that you want to join us. Before you create
          your account there are some important things you need to agree to:
        </p>
        <ul className="join__list">
          {policies.map(item => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <div className="join__warning">
          Tryst reserves the right to refuse advertising at our discretion, as we endeavour to maintain a high standard in
          quality, image presentation, and integrity.
        </div>
      </div>

      <div className="join__divider" />

      <div className="join__form">
        <h2>Provider sign up</h2>
        <div className="join__note">
          <strong>Want to contact providers?</strong> Create a{' '}
          <L>client account</L> instead.
        </div>

        {done ? (
          <div className="auth__done">
            <strong>Cuenta de demostración creada</strong>
            <span>No se ha enviado ni guardado ninguna información.</span>
            <button type="button" className="hc-btn" onClick={() => go('/')}>
              Volver al inicio
            </button>
          </div>
        ) : (
          <form onSubmit={submit} noValidate>
            <div className="field">
              <label htmlFor="su-name">Working name</label>
              <input id="su-name" type="text" value={form.name} onChange={set('name')} />
              <p className="field__hint">
                <span aria-hidden="true">ⓘ</span> This will be displayed on your profile. We recommend using your working name,
                not your legal name. No locations, emojis, or symbols please.
              </p>
            </div>
            <div className="field field--gap">
              <label htmlFor="su-email">Email address</label>
              <input id="su-email" type="email" value={form.email} onChange={set('email')} autoComplete="email" />
              <p className="field__hint">
                <span aria-hidden="true">ⓘ</span> This is how we will keep in touch with you. We recommend using a different
                address for your account and profile so you&rsquo;re always sure an email is really from us.
              </p>
            </div>
            <div className="field field--gap">
              <label htmlFor="su-password">Password</label>
              <input
                id="su-password"
                type="password"
                value={form.password}
                onChange={set('password')}
                autoComplete="new-password"
              />
              <p className="field__hint">
                <span aria-hidden="true">ⓘ</span> 8 characters minimum. Make sure to set a <strong>strong, unique</strong>{' '}
                password to protect your account.{' '}
                <L to="/support/new">Check out our password recommendations</L>{' '}
                for tips on creating and managing good passwords.
              </p>
            </div>
            <div className="field field--gap">
              <label htmlFor="su-repeat">Repeat your password</label>
              <input
                id="su-repeat"
                type="password"
                value={form.repeat}
                onChange={set('repeat')}
                autoComplete="new-password"
              />
            </div>
            <label className="checkline checkline--gap">
              <input type="checkbox" checked={agree} onChange={e => setAgree(e.target.checked)} />
              I agree to the platform policies and that I am over the age of 18 and the age of majority in my jurisdiction.
            </label>
            <p className="join__terms">
              By signing up to Tryst.link you agree that you are doing so of your own free will, free of outside pressure, and
              that you have read and agreed to our <strong>Advertising Policy</strong>, <strong>Terms of Service</strong>,{' '}
              <strong>Code of Conduct</strong>, and <strong>Privacy Policy</strong>.
            </p>
            {error && <p className="auth__error">{error}</p>}
            <div className="join__submit">
              <button type="submit" className="hc-btn hc-btn--primary">
                Next
              </button>
            </div>
          </form>
        )}
      </div>
    </section>
  )
}


/* En "Tryst around the world" cada sitio lleva a su búsqueda. El resto
   de páginas de texto no tienen a dónde llevar, así que onPlace no se
   les pasa y se pintan como siempre. */
const noSonSitios = new Set(['Jump to', 'North America', 'Asia', 'Australia + NZ', 'Europe'])

function DocPage({
  title,
  blocks,
  onPlace,
}: {
  title: string
  blocks: DocBlock[]
  onPlace?: (place: string) => void
}) {
  /* "View all" hereda la región que lo precede, así que se resuelve antes
     de pintar y no durante el render */
  const regionDe: string[] = []
  blocks.reduce((actual, b, i) => {
    const siguiente = b.k === 'h3' ? b.t : actual
    regionDe[i] = siguiente
    return siguiente
  }, '')

  return (
    <>
      <section className="docpage__head">
        <h1>{title}</h1>
      </section>
      <section className="docpage">
        <div className="docpage__body">
          {blocks.map((block, i) => {
            if (block.k === 'h3') return <h3 key={i}>{block.t}</h3>
            if (block.k === 'h2') {
              const pais = block.t.startsWith('View all in ') ? block.t.slice(12) : ''
              if (onPlace && pais) {
                return (
                  <h2 key={i}>
                    <button type="button" className="docpage__place" onClick={() => onPlace(pais)}>
                      {block.t}
                    </button>
                  </h2>
                )
              }
              return <h2 key={i}>{block.t}</h2>
            }
            if (block.k === 'li') return (
              <ul key={i}>
                <li>{docText(block)}</li>
              </ul>
            )
            if (onPlace && !noSonSitios.has(block.t)) {
              const destino = block.t === 'View all' ? regionDe[i] : block.t
              /* un sitio sin nadie se queda en texto: antes de enlazarlo
                 y dejar al cliente en una pantalla vacía, mejor así */
              if (hasProfilesIn(destino)) {
                return (
                  <p key={i}>
                    <button type="button" className="docpage__place" onClick={() => onPlace(destino)}>
                      {block.t}
                    </button>
                  </p>
                )
              }
              return (
                <p className="docpage__place--empty" key={i}>
                  {block.t}
                </p>
              )
            }
            return <p key={i}>{docText(block)}</p>
          })}
        </div>
      </section>
    </>
  )
}



/* ------------------------------------------------------------------ */
/* Application                                                         */
/* ------------------------------------------------------------------ */
export default function App() {
  const [route, setRoute] = useState<Route>(() => routeFromPath(window.location.pathname))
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
  const [page, setPage] = useState(1)

  const go = useCallback((path: string) => {
    window.history.pushState({}, '', path)
    setRoute(routeFromPath(path))
    window.scrollTo({ top: 0 })
  }, [])

  useEffect(() => {
    setNavigate(go)
  }, [go])

  useEffect(() => {
    const onPopState = () => setRoute(routeFromPath(window.location.pathname))
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  useEffect(() => {
    localStorage.setItem('tryst-saved', JSON.stringify(saved))
  }, [saved])

  useEffect(() => {
    document.title =
      route.page === 'search'
        ? 'Escorts available now | Tryst.link: Find independent escorts'
        : 'Tryst.link - Find independent escorts'
  }, [route])

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(''), 5000)
    return () => window.clearTimeout(timer)
  }, [notice])

  const activeCategory = route.category ? categories[route.category] : undefined
  const [appliedFilters, setAppliedFilters] = useState<Filters>(emptyFilters)
  const source = useMemo(() => {
    if (appliedFilters.genders.length > 0) {
      const slugs = appliedFilters.genders.map(g => genderToCategory[g]).filter(Boolean)
      const combined: Profile[] = []
      const seen = new Set<number>()
      for (const slug of slugs) {
        const cat = categories[slug]
        if (cat) for (const p of cat.profiles) if (!seen.has(p.id)) { seen.add(p.id); combined.push(p) }
      }
      if (combined.length > 0) return combined
    }
    if (activeCategory) return activeCategory.profiles
    return profiles
  }, [activeCategory, appliedFilters.genders])
  const results = useMemo(() => applyFilters(appliedFilters, source), [appliedFilters, source])
  const recentlyActive = useMemo(() => profiles.slice(12, 24), [])

  const update = (next: Partial<Filters>) => setFilters(current => ({ ...current, ...next }))
  const applySearch = () => setAppliedFilters({ ...filters })
  const toggleSave = (id: number) =>
    setSaved(items => (items.includes(id) ? items.filter(item => item !== id) : [...items, id]))

  const pickTag = (tag: string) => {
    /* esta no es una categoría: es la página "Tryst around the world" */
    if (tag === 'View all locations') {
      go('/p/locations')
      return
    }
    const slug = tagToCategory[tag]
    setPage(1)
    setFilters(current => ({ ...emptyFilters, distance: current.distance, label: slug ? '' : tag }))
    go(slug ? `/search/${slug}` : '/search')
  }

  /* los dos "Change" del pie abren su propio diálogo (nodes 37:4981 y
     37:7002); el de la portada de edad sigue llevando a la búsqueda */
  const [dialog, setDialog] = useState<'none' | 'prefs' | 'lang'>('none')
  const [language, setLanguage] = useState('English (International)')

  const changeGender = () => {
    setAgeState('agreed')
    sessionStorage.setItem('tryst-age-ok', 'yes')
    go('/search')
    window.setTimeout(() => document.querySelector<HTMLElement>('.inline-checkbutton__input')?.focus(), 60)
  }

  const profile = (route.profileId ? profilesById.get(route.profileId) : undefined) ?? profiles[0]
  const perPage = 24
  const pages = Math.max(1, Math.ceil(results.length / perPage))
  const current = Math.min(page, pages)
  const pageItems = results.slice((current - 1) * perPage, current * perPage)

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
          onOpen={id => go(`/profile/${id}`)}
          onSeeAll={() => go('/search/more-available')}
        />
        <div className="spacer-41" />
        <ProfileList
          title="Recently active"
          items={recentlyActive}
          saved={saved}
          onToggleSave={toggleSave}
          onOpen={id => go(`/profile/${id}`)}
          onSeeAll={() => go('/search/more-recent')}
          spaced
        />
        <Browse onPick={pickTag} />
        <HomeContent onPick={pickTag} onNotice={setNotice} onGo={go} />
      </>
    )
  } else if (route.page === 'search') {
    main = (
      <ResultsPage
        title={activeCategory?.label ?? filters.label ?? 'Escorts available now'}
        items={pageItems}
        total={results.length}
        page={current}
        pages={pages}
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
        onOpen={id => go(`/profile/${id}`)}
        onPage={next => {
          setPage(next)
          window.scrollTo({ top: 0 })
        }}
        onReset={() => {
          setPage(1)
          setFilters(emptyFilters)
          setAppliedFilters(emptyFilters)
        }}
        onPick={pickTag}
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
        onOpenProfile={id => go(`/profile/${id}`)}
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
  } else if (route.page === 'article') {
    const art = route.articleSlug ? articleBySlug[route.articleSlug] : undefined
    if (art) main = <ArticlePage article={art} go={go} onNotice={setNotice} />
  } else if (route.page === 'wp-error') {
    main = <CriticalErrorPage />
  } else if (route.page === 'support-centre') {
    main = <SupportCentrePage go={go} onNotice={setNotice} />
  } else if (route.page === 'status') {
    main = <StatusPage go={go} onNotice={setNotice} />
  } else if (route.page === 'login') {
    main = <LoginPage go={go} onNotice={setNotice} />
  } else if (route.page === 'signup') {
    main = <SignUpPage go={go} onNotice={setNotice} />
  } else if (route.page === 'password') {
    main = <PasswordResetPage onNotice={setNotice} />
  } else if (route.page === 'confirmation') {
    main = <ConfirmationHelpPage go={go} onNotice={setNotice} />
  } else if (route.page === 'support') {
    main = <SupportTicketPage go={go} onNotice={setNotice} />
  } else if (route.page === 'doc') {
    const doc = route.docSlug ? docPages[route.docSlug] : undefined
    if (doc)
      main = (
        <DocPage
          title={doc.title}
          blocks={doc.blocks}
          onPlace={
            route.docSlug === 'locations'
              ? place => {
                  /* los países tienen su propio listado; buscarlos por
                     ciudad daría cero, porque los perfiles guardan el
                     país abreviado ("Syracuse, NY, US") */
                  const slug = tagToCategory[place]
                  setPage(1)
                  if (slug) {
                    setFilters({ ...emptyFilters })
                    setAppliedFilters({ ...emptyFilters })
                    go(`/search/${slug}`)
                    return
                  }
                  const next = { ...emptyFilters, city: place }
                  setFilters(next)
                  setAppliedFilters(next)
                  go('/search')
                }
              : undefined
          }
        />
      )
  }

  return (
    <div className="site">
      {!['blog', 'client-guide', 'article', 'status', 'support-centre', 'wp-error'].includes(route.page) && (
        <Header go={go} />
      )}
      <main className={['blog', 'client-guide', 'article', 'status', 'support-centre', 'wp-error'].includes(route.page) ? undefined : 'body-top'}>{main}</main>
      {!['blog', 'client-guide', 'article', 'status', 'support-centre', 'wp-error'].includes(route.page) && (
        <Footer
          go={go}
          gender={filters.gender}
          onChangeGender={() => setDialog('prefs')}
          language={language}
          onChangeLanguage={() => setDialog('lang')}
          onCity={city => {
            /* hay dos estados: el del formulario y el que de verdad
               filtra. Hay que poner los dos, o la ciudad se escribe
               en la caja pero los resultados salen sin filtrar. */
            const next = { ...emptyFilters, city }
            setFilters(next)
            setAppliedFilters(next)
            setPage(1)
            go('/search')
          }}
        />
      )}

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

      {dialog === 'prefs' && (
        <PreferencesDialog
          lookingFor={filters.genders}
          onClose={() => setDialog('none')}
          onSave={next => {
            /* "Looking for" manda sobre lo que el pie anuncia y sobre
               lo que filtra la búsqueda */
            const siguiente = { ...filters, genders: next, gender: next[0] ?? 'Female', genderPicked: true }
            setFilters(siguiente)
            setAppliedFilters(siguiente)
            setPage(1)
            setDialog('none')
          }}
        />
      )}

      {dialog === 'lang' && (
        <LanguageDialog
          language={language}
          onClose={() => setDialog('none')}
          onSave={next => {
            setLanguage(next)
            setDialog('none')
            setNotice('Demostración: solo hay textos en inglés.')
          }}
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
