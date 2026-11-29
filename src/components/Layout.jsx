import { useEffect, useState } from 'react'
import { NavLink, Outlet, Link, useLocation } from 'react-router-dom'
import { useApp } from '../context/AppContext.jsx'
import Footer from './Footer.jsx'
import '../styles/layout.css'

const links = [
  { to: '/', label: 'Home', end: true },
  { to: '/properties', label: 'Properties' },
  { to: '/compare', label: 'Compare' },
  { to: '/saved', label: 'Saved' },
  { to: '/insights', label: 'My insights' },
]

export default function Layout() {
  const { favorites, compareList, status, reload, actionError, dismissError } = useApp()
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)

  // Close the mobile menu after navigating, and start each page at the top.
  useEffect(() => { setOpen(false); window.scrollTo(0, 0) }, [pathname])
  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <>
      <a href="#main" className="skip-link">Skip to content</a>
      <header className="site-header">
        <div className="container header-row">
          <Link to="/" className="brand"><span className="brand-mark" aria-hidden="true">N</span>NestFinder</Link>

          <button type="button" className="menu-btn" aria-expanded={open} aria-controls="main-nav" onClick={() => setOpen((o) => !o)}>
            <span className="sr-only">{open ? 'Close menu' : 'Open menu'}</span>
            <span className={'burger' + (open ? ' x' : '')} aria-hidden="true"><i /><i /><i /></span>
          </button>

          <nav id="main-nav" className={'nav' + (open ? ' open' : '')} aria-label="Main">
            {links.map((l) => (
              <NavLink key={l.to} to={l.to} end={l.end}>
                {l.label}
                {l.to === '/saved' && favorites.length > 0 && <span className="badge">{favorites.length}</span>}
                {l.to === '/compare' && compareList.length > 0 && <span className="badge">{compareList.length}</span>}
              </NavLink>
            ))}
            <Link to="/properties" className="btn btn-sm nav-cta">Find a property</Link>
          </nav>
        </div>
      </header>
      {status === 'error' && (
        <div className="api-banner" role="alert">
          <div className="container">
            <span><strong>Cannot reach the NestFinder server.</strong> Start the backend (<code>npm run dev</code> inside the <code>server</code> folder) and make sure MongoDB is running.</span>
            <button type="button" className="btn btn-sm" onClick={reload}>Retry</button>
          </div>
        </div>
      )}
      {actionError && (
        <div className="toast" role="alert">
          <span>{actionError}</span>
          <button type="button" onClick={dismissError} aria-label="Dismiss message">×</button>
        </div>
      )}
      <main id="main"><Outlet /></main>
      <Footer />
    </>
  )
}
