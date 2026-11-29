import { Link } from 'react-router-dom'
import { useMeta } from '../../hooks/useApi.js'
import EmiCalculator from './EmiCalculator.jsx'
import SectionHead from './SectionHead.jsx'

const FEATURES = [
  ['Verified listings', 'Every property shows its agent, status and full specifications up front.'],
  ['Virtual tours', 'Look around a home before you travel to see it.'],
  ['Compare and shortlist', 'Save favourites and compare up to three homes side by side.'],
  ['Book visits in minutes', 'Pick a slot, send an inquiry or request a callback from one place.'],
]
const STORIES = [
  ['Ananya G.', 'Jaipur', 'Comparing three flats side by side made the decision easy. We booked a visit the same evening.'],
  ['Vikram R.', 'Bengaluru', 'The virtual tour saved me a trip. I only visited the villa I already liked.'],
  ['Meera I.', 'Pune', 'Notes on my saved homes kept my questions organised for the agent. Very handy.'],
]

export default function Promos() {
  const { totals } = useMeta()
  const stats = [
    [totals.properties, 'Listings'],
    [totals.cities, 'Cities'],
    [totals.agents, 'Expert agents'],
    [totals.avgRating, 'Average rating'],
  ]

  return (
    <>
      <section className="home-section alt" aria-labelledby="promo-h">
        <div className="container">
          <SectionHead id="promo-h" title="Make your move with confidence" subtitle="Tools to help you budget and choose." />
          <div className="promo-grid">
            <EmiCalculator />
            <div className="promo-stack">
              <div className="promo-card dark">
                <span className="promo-badge">For you</span>
                <h3>Get picks based on what you browse</h3>
                <p>Search, view and save a few properties. Your insights page then shows the locations and property types you prefer, with recommended homes.</p>
                <Link to="/insights" className="btn btn-accent">See my insights</Link>
              </div>
              <div className="promo-card sun">
                <span className="promo-badge">Free service</span>
                <h3>Book a site visit this week</h3>
                <p>Choose a date and time that suits you. In person or by video call.</p>
                <Link to="/properties" className="btn">Find a home to visit</Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="home-section" aria-labelledby="why-h">
        <div className="container">
          <SectionHead id="why-h" title="Why people choose NestFinder" />
          <ul className="stat-strip">
            {stats.map(([n, l]) => <li key={l}><strong>{n}</strong><span>{l}</span></li>)}
          </ul>
          <ul className="feature-grid">
            {FEATURES.map(([t, d], i) => (
              <li key={t}><span className="f-num" aria-hidden="true">{i + 1}</span><h3>{t}</h3><p className="muted">{d}</p></li>
            ))}
          </ul>
        </div>
      </section>

      <section className="home-section alt" aria-labelledby="story-h">
        <div className="container">
          <SectionHead id="story-h" title="What buyers say" subtitle="Sample testimonials for demonstration." />
          <ul className="story-grid">
            {STORIES.map(([name, city, text]) => (
              <li key={name} className="story">
                <p>“{text}”</p>
                <div className="story-by"><span className="avatar" aria-hidden="true">{name[0]}</span><div><strong>{name}</strong><div className="muted small">{city}</div></div></div>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  )
}
