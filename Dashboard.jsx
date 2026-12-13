
import { useEffect, useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import api from '../services/api'
import '../App.css'

function Dashboard() {
  const navigate = useNavigate()

  const [user, setUser] = useState(null)
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const token = localStorage.getItem('access')

    if (!token) {
      navigate('/login')
      return
    }

    const headers = {
      Authorization: `Bearer ${token}`
    }

    const loadDashboard = async () => {
      try {
        const [profileResponse, eventsResponse] = await Promise.all([
          api.get('/profile/', { headers }),
          api.get('/events/')
        ])

        const profileData = profileResponse.data
        setUser(
          profileData.user ||
          profileData.profile ||
          profileData
        )

        setEvents(eventsResponse.data.events || [])
      } catch (err) {
        console.error('Dashboard Error:', err.response?.data || err)

        if (err.response?.status === 401) {
          localStorage.removeItem('access')
          localStorage.removeItem('refresh')
          navigate('/login')
          return
        }

        setError('Unable to load dashboard. Please try again.')
      } finally {
        setLoading(false)
      }
    }

    loadDashboard()
  }, [navigate])

  const handleLogout = () => {
    localStorage.removeItem('access')
    localStorage.removeItem('refresh')
    navigate('/login')
  }

  if (loading) {
    return <div className="dashboard-loading">Loading Dashboard...</div>
  }

  return (
    <div className="dashboard-page">

      <header className="dashboard-navbar">
        <Link to="/" className="auth-logo">
          Event<span>Ease.</span>
        </Link>

        <nav>
          <Link to="/">Home</Link>
          <a href="#events">Events</a>
          <a href="#profile">My Profile</a>
          <button onClick={handleLogout} className="dashboard-logout">
            Logout
          </button>
        </nav>
      </header>

      <main className="dashboard-container">

        <section className="dashboard-welcome">
          <div>
            <p className="auth-tag">USER DASHBOARD</p>
            <h1>
              Welcome, {user?.name || user?.full_name || user?.email || 'User'}!
            </h1>
            <p>Discover events and manage your bookings in one place.</p>
          </div>
        </section>

        {error && <p className="auth-error">{error}</p>}

        <section className="dashboard-stats">
          <div className="dashboard-stat-card">
            <h3>{events.length}</h3>
            <p>Available Events</p>
          </div>

          <div className="dashboard-stat-card">
            <h3>My Bookings</h3>
            <p>View your ticket bookings</p>
            <button onClick={() => navigate('/my-bookings')}>
  View Bookings
</button>
          </div>

          <div className="dashboard-stat-card">
            <h3>My Profile</h3>
            <p>View your account details</p>
            <button onClick={() => navigate('/profile')}>
              View Profile
            </button>
          </div>
        </section>

        <section className="dashboard-profile" id="profile">
          <h2>My Profile</h2>

          <p><strong>Name:</strong> {user?.name || user?.full_name || 'Not available'}</p>
          <p><strong>Email:</strong> {user?.email || 'Not available'}</p>
        </section>

        <section className="dashboard-events" id="events">
          <h2>Available Events</h2>
          <p className="dashboard-section-subtitle">
            Explore upcoming events.
          </p>

          {events.length === 0 ? (
            <p>No events available right now.</p>
          ) : (
            <div className="dashboard-event-grid">
              {events.map((event) => (
                <div className="dashboard-event-card" key={event._id}>
                  <h3>{event.title}</h3>
                  <p>{event.description}</p>
                  <p><strong>Venue:</strong> {event.venue}</p>
                  <p><strong>Date:</strong> {event.date}</p>
                  <p><strong>Time:</strong> {event.time}</p>
                  <p><strong>Ticket Price:</strong> ₹{event.ticket_price}</p>
                  <p><strong>Available Seats:</strong> {event.available_seats}</p>
                  <button onClick={() => navigate('/book-tickets')}>
  Book Tickets
</button>
                </div>
              ))}
            </div>
          )}
        </section>

      </main>

      <footer className="dashboard-footer">
        © 2026 EventEase. All rights reserved.
      </footer>

    </div>
  )
}

export default Dashboard
