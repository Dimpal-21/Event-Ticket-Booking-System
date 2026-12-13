import { useEffect, useState } from 'react'
import api from '../services/api'
import '../App.css'

function Home() {
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const fetchEvents = async () => {
      try {
        const response = await api.get('/events/')
        setEvents(response.data.events)
      } catch (err) {
        console.error(err)
        setError('Unable to load events.')
      } finally {
        setLoading(false)
      }
    }

    fetchEvents()
  }, [])

  return (
    <div className="app">
      <nav className="navbar">
        <a href="/" className="logo">Event<span>Ease.</span></a>

        <div className="nav-links">
          <a href="#home">Home</a>
          <a href="#events">Explore Events</a>
          <a href="#about">About</a>
        </div>

        <div className="nav-actions">
          <a href="/login" className="login-btn">Login</a>
          <a href="/register" className="signup-btn">Sign Up</a>
        </div>
      </nav>

      <main>
        <section className="hero" id="home">
          <div className="hero-content">
            <p className="hero-tag">YOUR NEXT EXPERIENCE STARTS HERE</p>
            <h1>Discover Events.<br />Create <span>Memories.</span></h1>
            <p className="hero-description">
              Find amazing events around you and book your tickets easily.
            </p>
            <a href="#events" className="explore-btn">Explore Events →</a>
          </div>

          <div className="hero-visual">
            <div className="hero-circle"><span>🎟️</span></div>
          </div>
        </section>

        <section className="events-section" id="events">
          <div className="section-heading">
            <div>
              <p className="section-tag">DON'T MISS OUT</p>
              <h2>Upcoming Events</h2>
              <p>Explore exciting events and book your tickets.</p>
            </div>
          </div>

          <div className="event-grid">
            {loading && <p>Loading events...</p>}
            {error && <p className="error-message">{error}</p>}

            {!loading && !error && events.length === 0 && (
              <p>No events available right now.</p>
            )}

            {events.map((event) => (
              <article className="event-card" key={event._id}>
                <div className="event-image blue">
                  <span>🎟️</span>
                  <span className="event-category">UPCOMING EVENT</span>
                </div>

                <div className="event-info">
                  <p className="event-date">📅 {event.date}</p>
                  <h3>{event.title}</h3>
                  <p className="event-description">{event.description}</p>
                  <p className="event-location">📍 {event.venue}</p>
                  <p className="event-location">🕒 {event.time}</p>

                  <div className="event-bottom">
                    <div>
                      <small>Ticket Price</small>
                      <strong>₹{Number(event.ticket_price).toLocaleString('en-IN')}</strong>
                    </div>
                    <button className="book-btn" onClick={() => alert('Booking feature coming soon!')}>
                      Book Now
                    </button>
                  </div>

                  <p className="event-location">
                    Available Seats: {event.available_seats}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="about-section" id="about">
          <h2>Your Events, Your Moments.</h2>
          <p>Discover, book, and enjoy events with a simple and secure ticket booking experience.</p>
        </section>
      </main>

      <footer className="footer">
        <a href="/" className="logo">Event<span>Ease.</span></a>
        <p>© 2026 EventEase. All rights reserved.</p>
      </footer>
    </div>
  )
}

export default Home