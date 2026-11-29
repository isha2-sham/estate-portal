import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import Home from './pages/Home.jsx'
import Listings from './pages/Listings.jsx'
import PropertyDetails from './pages/PropertyDetails.jsx'
import Shortlist from './pages/Shortlist.jsx'
import Inquiry from './pages/Inquiry.jsx'
import Saved from './pages/Saved.jsx'
import Dashboard from './pages/Dashboard.jsx'
import NotFound from './pages/NotFound.jsx'

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="properties" element={<Listings />} />
        <Route path="properties/:id" element={<PropertyDetails />} />
        <Route path="compare" element={<Shortlist />} />
        <Route path="inquiry/:id" element={<Inquiry />} />
        <Route path="saved" element={<Saved />} />
        <Route path="insights" element={<Dashboard />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
