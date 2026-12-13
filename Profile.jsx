
import { useEffect, useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import api from '../services/api'
import '../App.css'

function Profile() {
  const navigate = useNavigate()
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const token = localStorage.getItem('access')

    if (!token) {
      navigate('/login')
      return
    }

    const loadProfile = async () => {
      try {
        const response = await api.get('/profile/', {
          headers: {
            Authorization: `Bearer ${token}`
          }
        })

        const data = response.data
        setUser(data.user || data.profile || data)
      } catch (err) {
        console.error('Profile Error:', err.response?.data || err)

        if (err.response?.status === 401) {
          localStorage.removeItem('access')
          localStorage.removeItem('refresh')
          navigate('/login')
          return
        }

        setError('Unable to load profile. Please try again.')
      } finally {
        setLoading(false)
      }
    }

    loadProfile()
  }, [navigate])

  const handleLogout = () => {
    localStorage.removeItem('access')
    localStorage.removeItem('refresh')
    navigate('/login')
  }

  if (loading) {
    return <div className="dashboard-loading">Loading Profile...</div>
  }

  return (
    <div className="dashboard-page">
      <header className="dashboard-navbar">
        <Link to="/" className="auth-logo">
          Event<span>Ease.</span>
        </Link>

        <nav>
          <Link to="/dashboard">Dashboard</Link>
          <Link to="/my-bookings">My Bookings</Link>
          <button onClick={handleLogout} className="dashboard-logout">
            Logout
          </button>
        </nav>
      </header>

      <main className="dashboard-container">
        <section className="dashboard-welcome">
          <div>
            <p className="auth-tag">MY ACCOUNT</p>
            <h1>My Profile</h1>
            <p>View your personal account details.</p>
          </div>
        </section>

        {error && <p className="auth-error">{error}</p>}

        {user && (
          <section className="dashboard-profile">
            <h2>Profile Details</h2>
            <p><strong>Name:</strong> {user.name || user.full_name || 'Not available'}</p>
            <p><strong>Email:</strong> {user.email || 'Not available'}</p>
            <p><strong>Role:</strong> {user.role || 'User'}</p>
          </section>
        )}

        <button onClick={() => navigate('/dashboard')}>
          Back to Dashboard
        </button>
      </main>
    </div>
  )
}

export default Profile
