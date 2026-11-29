import { useEffect, useState } from 'react';
import { api } from '../api/client.js';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  CartesianGrid,
} from 'recharts';
import PropertyCard from '../components/PropertyCard';
import { getVisitorId } from '../api/client';
import '../styles/dashboard.css';

const COLORS = ['#0f766e', '#f59e0b', '#0284c7', '#7c3aed', '#e11d48'];

export default function Dashboard() {
  const [activities, setActivities] = useState([]);
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      setError('');
      try {
        const apiBase = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');
        const [actRes, propData] = await Promise.all([
          fetch(`${apiBase}/activity`, {
            headers: { 'x-visitor-id': getVisitorId() },
          }),
          api.listProperties({ limit: 50 }),
        ]);
        if (!actRes.ok) throw new Error(`Activity request failed (${actRes.status})`);
        const actData = await actRes.json();

        setActivities(actData.items || []);
        setProperties(propData.items || []);
      } catch {
        setError('Could not load dashboard data. Check that the backend is running.');
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, []);

  // Map propertyId -> property object so we know the city & category of viewed/saved properties
  const propById = new Map(properties.map((p) => [p.id, p]));

  // Count activity by city, property category, and action type
  const cityCounts = {};
  const categoryCounts = {};
  const actionCounts = {};

  activities.forEach((act) => {
    const prop = act.propertyId ? propById.get(act.propertyId) : null;
    const city = act.location || prop?.location;
    const category = act.propertyType || prop?.category;

    if (city) cityCounts[city] = (cityCounts[city] || 0) + 1;
    if (category) categoryCounts[category] = (categoryCounts[category] || 0) + 1;
    if (act.type) actionCounts[act.type] = (actionCounts[act.type] || 0) + 1;
  });

  const cityData = Object.entries(cityCounts)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);

  const categoryData = Object.entries(categoryCounts)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);

  const actionData = Object.entries(actionCounts)
    .map(([type, count]) => ({ type, count }))
    .sort((a, b) => b.count - a.count);

  const topCity = cityData[0]?.name || 'None yet';
  const topCategory = categoryData[0]?.name || 'None yet';

  // Recommend properties that match the user's top city or top category
  const recommended = (
    activities.length > 0
      ? properties.filter(
          (p) => p.location === topCity || p.category === topCategory
        )
      : properties.filter((p) => p.featured)
  ).slice(0, 6);

  return (
    <main id="main-content" className="container ai-dash">
      <section className="ai-hero">
        <div>
          <span className="ai-badge">Smart Property Insights</span>
          <h1>Your Personalized Property Insights</h1>
          <p>
            Tailored recommendations and market preferences curated from your recent searches and browsing activity.
          </p>
        </div>
      </section>

      {error && (
        <div className="ai-empty" role="alert">
          <h3>Notice</h3>
          <p>{error}</p>
        </div>
      )}

      {loading ? (
        <div className="ai-empty">
          <h3>Loading your activity...</h3>
        </div>
      ) : (
        <>
          <section className="ai-kpi-grid" aria-label="Summary cards">
            <div className="ai-kpi-card">
              <div className="ai-kpi-label">Preferred City</div>
              <div className="ai-kpi-value">{topCity}</div>
              <div className="ai-kpi-sub">
                {cityData[0] ? `${cityData[0].count} interactions` : 'Search a city to track'}
              </div>
            </div>

            <div className="ai-kpi-card">
              <div className="ai-kpi-label">Preferred Category</div>
              <div className="ai-kpi-value">{topCategory}</div>
              <div className="ai-kpi-sub">
                {categoryData[0]
                  ? `${categoryData[0].count} interactions`
                  : 'View or filter properties'}
              </div>
            </div>

            <div className="ai-kpi-card">
              <div className="ai-kpi-label">Total Actions</div>
              <div className="ai-kpi-value">{activities.length}</div>
              <div className="ai-kpi-sub">Total browsing interactions</div>
            </div>

            <div className="ai-kpi-card">
              <div className="ai-kpi-label">Shortlisted / Saved</div>
              <div className="ai-kpi-value">{actionCounts.shortlist || 0}</div>
              <div className="ai-kpi-sub">Properties saved by you</div>
            </div>
          </section>

          {activities.length === 0 ? (
            <div className="ai-empty">
              <h3>No buyer activity recorded yet</h3>
              <p>
                Go to Properties, search a city, or open and save a listing — your
                behavior charts and recommendations will update automatically.
              </p>
              <Link to="/properties" className="btn btn-primary">
                Browse Properties
              </Link>
            </div>
          ) : (
            <section className="ai-charts-grid" aria-label="Behavior charts">
              <div className="ai-panel">
                <h2>Preferred Locations</h2>
                <p className="ai-panel-sub">Number of searches, views, and saves per city</p>
                <div className="ai-chart-box">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={cityData} margin={{ top: 8, right: 12, left: -16, bottom: 4 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                      <Tooltip />
                      <Bar dataKey="count" name="Interactions" fill="#0f766e" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="ai-panel">
                <h2>Preferred Property Types</h2>
                <p className="ai-panel-sub">Breakdown of property types you explored most</p>
                <div className="ai-chart-box">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={categoryData}
                        dataKey="count"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={84}
                        paddingAngle={3}
                        label={({ name, count }) => `${name} (${count})`}
                      >
                        {categoryData.map((entry, idx) => (
                          <Cell key={entry.name} fill={COLORS[idx % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="ai-panel">
                <h2>Activity Breakdown</h2>
                <p className="ai-panel-sub">Summary of your recent browsing activity</p>
                <div className="ai-signals-list">
                  {actionData.map((item) => (
                    <div key={item.type} className="ai-signal-row">
                      <span className="ai-signal-tag">{item.type}</span>
                      <span className="ai-signal-weight">{item.count}</span>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}

          <section aria-label="Recommended properties">
            <div className="ai-rec-header">
              <div>
                <h2>Recommended Properties</h2>
                <p>
                  {activities.length > 0
                    ? `Filtered based on your interest in ${topCity} and ${topCategory} properties`
                    : 'Featured properties'}
                </p>
              </div>
              <Link to="/properties" className="btn btn-outline">
                View All Properties →
              </Link>
            </div>

            <div className="ai-rec-grid">
              {recommended.map((property) => (
                <div key={property.id} className="ai-rec-item">
                  <PropertyCard property={property} />
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </main>
  );
}
