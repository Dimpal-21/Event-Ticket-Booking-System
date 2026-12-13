
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../services/api'
import '../App.css'

function MyBookings() {
  const navigate = useNavigate()

  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [cancellingId, setCancellingId] = useState('')

  const loadBookings = async () => {
    try {
      const token = localStorage.getItem('access')

      const response = await api.get('/bookings/my-bookings/', {
        headers: {
          Authorization: `Bearer ${token}`
        }
      })

      setBookings(response.data.bookings || [])
    } catch (err) {
      console.error('Bookings Error:', err.response?.data || err)

      if (err.response?.status === 401) {
        localStorage.removeItem('access')
        localStorage.removeItem('refresh')
        navigate('/login')
        return
      }

      setError('Unable to load bookings.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (!localStorage.getItem('access')) {
      navigate('/login')
      return
    }

    loadBookings()
  }, [navigate])

  const handleCancel = async (bookingId) => {
    const confirmed = window.confirm(
      'Are you sure you want to cancel this booking?'
    )

    if (!confirmed) return

    setCancellingId(bookingId)
    setError('')
    setMessage('')

    try {
      const token = localStorage.getItem('access')

      const response = await api.post(
        `/bookings/cancel/${bookingId}/`,
        {},
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      )

      setMessage(
        response.data.message || 'Booking cancelled successfully.'
      )

      await loadBookings()
    } catch (err) {
      console.error('Cancel Error:', err.response?.data || err)

      setError(
        err.response?.data?.error ||
        'Unable to cancel booking.'
      )
    } finally {
      setCancellingId('')
    }
  }

  if (loading) {
    return <div className="dashboard-loading">Loading Bookings...</div>
  }

  return (
    <div className="my-bookings-page">
      <div className="my-bookings-container">

        <div className="booking-navigation">
          <button
            className="booking-back"
            onClick={() => navigate('/dashboard')}
          >
            ← Back to Dashboard
          </button>

          <button
            className="booking-back"
            onClick={() => navigate('/profile')}
          >
            My Profile
          </button>
        </div>

        <h1>My Bookings</h1>
        <p>Manage your event tickets here.</p>

        {error && <p className="auth-error">{error}</p>}
        {message && <p className="booking-success">{message}</p>}

        {bookings.length === 0 ? (
          <div className="empty-bookings">
            <h2>No Bookings Yet</h2>
            <p>You haven't booked any event tickets.</p>

            <button
              className="auth-submit"
              onClick={() => navigate('/book-tickets')}
            >
              Explore Events
            </button>
          </div>
        ) : (
          <div className="my-bookings-grid">
            {bookings.map((booking) => (
              <div
                className="my-booking-card"
                key={booking.booking_id}
              >
                <h2>{booking.event_title}</h2>

                <p>
                  <strong>Booking ID:</strong> {booking.booking_id}
                </p>

                <p>
                  <strong>Tickets:</strong> {booking.quantity}
                </p>

                <p>
                  <strong>Price per Ticket:</strong> ₹{booking.ticket_price}
                </p>

                <p>
                  <strong>Total Amount:</strong> ₹{booking.total_price}
                </p>

                <p>
                  <strong>Booked At:</strong>{' '}
                  {booking.booked_at
                    ? new Date(booking.booked_at).toLocaleString()
                    : 'Not available'}
                </p>

                <p>
                  <strong>Status:</strong>{' '}
                  <span
                    className={
                      booking.status === 'confirmed'
                        ? 'booking-confirmed'
                        : 'booking-cancelled'
                    }
                  >
                    {booking.status}
                  </span>
                </p>

                {booking.status === 'confirmed' && (
                  <button
                    className="cancel-booking-button"
                    onClick={() => handleCancel(booking.booking_id)}
                    disabled={cancellingId === booking.booking_id}
                  >
                    {cancellingId === booking.booking_id
                      ? 'Cancelling...'
                      : 'Cancel Booking'}
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

      </div>
    </div>
  )
}

export default MyBookings
