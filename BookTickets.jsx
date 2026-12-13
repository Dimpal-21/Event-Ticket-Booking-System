
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../services/api'
import '../App.css'

const loadRazorpayScript = () => {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true)
      return
    }

    const script = document.createElement('script')
    script.src = 'https://checkout.razorpay.com/v1/checkout.js'
    script.onload = () => resolve(true)
    script.onerror = () => resolve(false)
    document.body.appendChild(script)
  })
}

function BookTickets() {
  const navigate = useNavigate()

  const [events, setEvents] = useState([])
  const [eventId, setEventId] = useState('')
  const [quantity, setQuantity] = useState(1)
  const [loading, setLoading] = useState(true)
  const [booking, setBooking] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const token = localStorage.getItem('access')

  const loadEvents = async () => {
    const response = await api.get('/events/')
    const eventList = response.data.events || []
    setEvents(eventList)
  }

  useEffect(() => {
    if (!token) {
      navigate('/login')
      return
    }

    loadEvents()
      .then(() => {})
      .catch((err) => {
        console.error(err)
        setError('Unable to load events.')
      })
      .finally(() => setLoading(false))
  }, [navigate])

  const selectedEvent = events.find(
    (event) => event._id === eventId
  )

  const totalPrice = selectedEvent
    ? Number(selectedEvent.ticket_price) * quantity
    : 0

  const handleBooking = async (e) => {
    e.preventDefault()
    setError('')
    setMessage('')

    if (!selectedEvent) {
      setError('Please select an event.')
      return
    }

    if (
      quantity < 1 ||
      quantity > selectedEvent.available_seats
    ) {
      setError('Please enter a valid ticket quantity.')
      return
    }

    setBooking(true)

    try {
      const scriptLoaded = await loadRazorpayScript()

      if (!scriptLoaded) {
        throw new Error('Unable to load Razorpay Checkout.')
      }

      const orderResponse = await api.post(
        '/bookings/create-order/',
        {
          event_id: eventId,
          quantity: quantity
        },
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      )

      const order = orderResponse.data

      const options = {
        key: order.key_id,
        amount: order.amount,
        currency: order.currency,
        name: 'EventEase',
        description: order.event_title,
        order_id: order.order_id,

        handler: async function (paymentResponse) {
          try {
            const verifyResponse = await api.post(
              '/bookings/verify-payment/',
              {
                razorpay_order_id:
                  paymentResponse.razorpay_order_id,
                razorpay_payment_id:
                  paymentResponse.razorpay_payment_id,
                razorpay_signature:
                  paymentResponse.razorpay_signature
              },
              {
                headers: {
                  Authorization: `Bearer ${token}`
                }
              }
            )

            setMessage(
              `Payment successful! Booking ID: ${verifyResponse.data.booking_id}`
            )

            setQuantity(1)
            await loadEvents()

          } catch (err) {
            console.error(
              'Payment Verification Error:',
              err.response?.data || err
            )

            setError(
              err.response?.data?.error ||
              'Payment received, but verification failed. Please contact support.'
            )
          } finally {
            setBooking(false)
          }
        },

        modal: {
          ondismiss: function () {
            setBooking(false)
            setError('Payment window closed. No booking confirmed.')
          }
        },

        theme: {
          color: '#6c63ff'
        }
      }

      const razorpay = new window.Razorpay(options)

      razorpay.on('payment.failed', function (response) {
        setError(
          response.error?.description ||
          'Payment failed. Please try again.'
        )
        setBooking(false)
      })

      razorpay.open()

    } catch (err) {
      console.error(
        'Payment Error:',
        err.response?.data || err
      )

      if (err.response?.status === 401) {
        localStorage.removeItem('access')
        localStorage.removeItem('refresh')
        navigate('/login')
        return
      }

      setError(
        err.response?.data?.error ||
        err.message ||
        'Unable to start payment.'
      )

      setBooking(false)
    }
  }

  if (loading) {
    return <div className="dashboard-loading">Loading Events...</div>
  }

  return (
    <div className="booking-page">
      <div className="booking-container">

        <button
          className="booking-back"
          onClick={() => navigate('/dashboard')}
        >
          Back to Dashboard
        </button>

        <div className="booking-card">
          <p className="auth-tag">EVENTEASE</p>
          <h1>Book Your Tickets</h1>
          <p>Choose your event and pay securely.</p>

          {error && <p className="auth-error">{error}</p>}
          {message && <p className="booking-success">{message}</p>}

          {events.length === 0 ? (
            <p>No events are available right now.</p>
          ) : (
            <form onSubmit={handleBooking}>

              <label>Select Event</label>

              <select
                value={eventId}
                onChange={(e) => setEventId(e.target.value)}
                required
              >
                {events.map((event) => (
                  <option key={event._id} value={event._id}>
                    {event.title}
                  </option>
                ))}
              </select>

              {selectedEvent && (
                <div className="booking-event-info">
                  <h3>{selectedEvent.title}</h3>
                  <p><strong>Venue:</strong> {selectedEvent.venue}</p>
                  <p><strong>Date:</strong> {selectedEvent.date}</p>
                  <p><strong>Time:</strong> {selectedEvent.time}</p>
                  <p>
                    <strong>Available Seats:</strong>{' '}
                    {selectedEvent.available_seats}
                  </p>
                  <p>
                    <strong>Price per Ticket:</strong>{' '}
                    INR {selectedEvent.ticket_price}
                  </p>
                </div>
              )}

              <label>Number of Tickets</label>

              <input
                type="number"
                min="1"
                max={selectedEvent?.available_seats || 1}
                value={quantity}
                onChange={(e) =>
                  setQuantity(Math.max(1, Number(e.target.value)))
                }
                required
              />

              <div className="booking-total">
                <span>Total Amount</span>
                <h2>INR {totalPrice.toFixed(2)}</h2>
              </div>

              <button
                className="auth-submit"
                type="submit"
                disabled={
                  booking ||
                  !selectedEvent ||
                  selectedEvent.available_seats < 1
                }
              >
                {booking ? 'Processing...' : 'Pay Now'}
              </button>

            </form>
          )}

          <button
            className="booking-history-button"
            onClick={() => navigate('/my-bookings')}
          >
            View My Bookings
          </button>

        </div>
      </div>
    </div>
  )
}

export default BookTickets
