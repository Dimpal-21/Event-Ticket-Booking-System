
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../services/api'
import '../App.css'

const emptyForm = {
  title: '',
  description: '',
  venue: '',
  date: '',
  time: '',
  ticket_price: '',
  total_seats: ''
}

function AdminDashboard() {
  const navigate = useNavigate()

  const [events, setEvents] = useState([])
  const [bookings, setBookings] = useState([])
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState(null)
  const [activeTab, setActiveTab] = useState('events')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const getHeaders = () => ({
    Authorization: `Bearer ${localStorage.getItem('access')}`
  })

  const loadData = async () => {
    try {
      const [eventResponse, bookingResponse] = await Promise.all([
        api.get('/events/'),
        api.get('/bookings/admin/all/', {
          headers: getHeaders()
        })
      ])

      setEvents(eventResponse.data.events || [])
      setBookings(bookingResponse.data.bookings || [])
    } catch (err) {
      console.error('Admin dashboard error:', err.response?.data || err)

      if (err.response?.status === 401) {
        localStorage.removeItem('access')
        localStorage.removeItem('refresh')
        navigate('/login')
        return
      }

      setError(
        err.response?.status === 403
          ? 'Access denied. Login with admin account.'
          : 'Unable to load admin dashboard.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (!localStorage.getItem('access')) {
      navigate('/login')
      return
    }

    loadData()
  }, [navigate])

  const handleChange = (e) => {
    const { name, value } = e.target

    setForm(prev => ({
      ...prev,
      [name]: value
    }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    setError('')
    setMessage('')
    setSaving(true)

    const data = {
      ...form,
      ticket_price: Number(form.ticket_price),
      total_seats: Number(form.total_seats)
    }

    try {
      if (editingId) {
        const response = await api.put(
          `/events/${editingId}/update/`,
          data,
          { headers: getHeaders() }
        )

        setMessage(response.data.message || 'Event updated successfully!')
      } else {
        const response = await api.post(
          '/events/create/',
          data,
          { headers: getHeaders() }
        )

        setMessage(response.data.message || 'Event created successfully!')
      }

      setForm(emptyForm)
      setEditingId(null)
      await loadData()

    } catch (err) {
      console.error('Save Event Error:', err.response?.data || err)

      setError(
        JSON.stringify(err.response?.data) ||
        err.message ||
        'Unable to save event.'
      )
    } finally {
      setSaving(false)
    }
  }

  const handleEdit = (event) => {
    setEditingId(event._id)

    setForm({
      title: event.title || '',
      description: event.description || '',
      venue: event.venue || '',
      date: event.date || '',
      time: event.time || '',
      ticket_price: String(event.ticket_price ?? ''),
      total_seats: String(event.total_seats ?? '')
    })

    setActiveTab('events')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleDelete = async (eventId) => {
    if (!window.confirm('Are you sure you want to delete this event?')) {
      return
    }

    setError('')
    setMessage('')

    try {
      const response = await api.delete(
        `/events/${eventId}/delete/`,
        { headers: getHeaders() }
      )

      setMessage(response.data.message || 'Event deleted successfully!')
      await loadData()

    } catch (err) {
      console.error('Delete Event Error:', err.response?.data || err)

      setError(
        JSON.stringify(err.response?.data) ||
        'Unable to delete event.'
      )
    }
  }

  const handleLogout = () => {
    localStorage.removeItem('access')
    localStorage.removeItem('refresh')
    navigate('/login')
  }

  if (loading) {
    return <div className="dashboard-loading">Loading Admin Dashboard...</div>
  }

  return (
    <div className="admin-page">

      <header className="admin-navbar">
        <h2>Event<span>Ease.</span> Admin</h2>

        <div>
          <button onClick={() => navigate('/dashboard')}>
            User Dashboard
          </button>

          <button onClick={handleLogout} className="admin-logout">
            Logout
          </button>
        </div>
      </header>

      <main className="admin-container">

        <section className="admin-welcome">
          <p>ADMIN PANEL</p>
          <h1>Welcome to Admin Dashboard</h1>
          <span>Manage events and bookings from one place.</span>
        </section>

        {error && <p className="auth-error">{error}</p>}
        {message && <p className="booking-success">{message}</p>}

        <div className="admin-stats">
          <div>
            <h2>{events.length}</h2>
            <p>Total Events</p>
          </div>

          <div>
            <h2>{bookings.length}</h2>
            <p>Total Bookings</p>
          </div>

          <div>
            <h2>{bookings.filter(b => b.status === 'confirmed').length}</h2>
            <p>Confirmed Bookings</p>
          </div>
        </div>

        <div className="admin-tabs">
          <button
            className={activeTab === 'events' ? 'active' : ''}
            onClick={() => setActiveTab('events')}
          >
            Manage Events
          </button>

          <button
            className={activeTab === 'bookings' ? 'active' : ''}
            onClick={() => setActiveTab('bookings')}
          >
            All Bookings
          </button>
        </div>

        {activeTab === 'events' && (
          <section className="admin-section">

            <h2>{editingId ? 'Edit Event' : 'Add New Event'}</h2>

            <form className="admin-form" onSubmit={handleSubmit}>

              <label>Event Title</label>
              <input
                name="title"
                value={form.title}
                onChange={handleChange}
                required
              />

              <label>Description</label>
              <textarea
                name="description"
                value={form.description}
                onChange={handleChange}
              />

              <label>Venue</label>
              <input
                name="venue"
                value={form.venue}
                onChange={handleChange}
                required
              />

              <label>Date</label>
              <input
                type="date"
                name="date"
                value={form.date}
                onChange={handleChange}
                required
              />

              <label>Time</label>
              <input
                type="time"
                name="time"
                value={form.time}
                onChange={handleChange}
              />

              <label>Ticket Price (INR)</label>
              <input
                type="number"
                min="0"
                step="0.01"
                name="ticket_price"
                value={form.ticket_price}
                onChange={handleChange}
                required
              />

              <label>Total Seats</label>
              <input
                type="number"
                min="1"
                name="total_seats"
                value={form.total_seats}
                onChange={handleChange}
                required
              />

              <button type="submit" disabled={saving}>
                {saving
                  ? 'Saving...'
                  : editingId
                    ? 'Update Event'
                    : 'Add Event'}
              </button>

              {editingId && (
                <button
                  type="button"
                  className="admin-cancel-edit"
                  onClick={() => {
                    setEditingId(null)
                    setForm(emptyForm)
                  }}
                >
                  Cancel Edit
                </button>
              )}

            </form>

            <h2 className="admin-list-heading">All Events</h2>

            <div className="admin-event-grid">
              {events.map(event => (
                <div className="admin-event-card" key={event._id}>
                  <h3>{event.title}</h3>
                  <p>{event.description}</p>
                  <p>Venue: {event.venue}</p>
                  <p>Date: {event.date}</p>
                  <p>Price: INR {event.ticket_price}</p>
                  <p>Available Seats: {event.available_seats}</p>

                  <button onClick={() => handleEdit(event)}>
                    Edit
                  </button>

                  <button
                    className="admin-delete"
                    onClick={() => handleDelete(event._id)}
                  >
                    Delete
                  </button>
                </div>
              ))}
            </div>

          </section>
        )}

        {activeTab === 'bookings' && (
          <section className="admin-section">
            <h2>All Bookings</h2>

            {bookings.length === 0 ? (
              <p>No bookings available.</p>
            ) : (
              <div className="admin-table-wrapper">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>User</th>
                      <th>Email</th>
                      <th>Event</th>
                      <th>Tickets</th>
                      <th>Total</th>
                      <th>Status</th>
                    </tr>
                  </thead>

                  <tbody>
                    {bookings.map(booking => (
                      <tr key={booking.booking_id}>
                        <td>{booking.user_name}</td>
                        <td>{booking.user_email}</td>
                        <td>{booking.event_title}</td>
                        <td>{booking.quantity}</td>
                        <td>INR {booking.total_price}</td>
                        <td>{booking.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

      </main>
    </div>
  )
}

export default AdminDashboard
