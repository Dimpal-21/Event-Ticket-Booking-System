
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api from '../services/api'

function Register() {
  const navigate = useNavigate()

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: ''
  })

  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    setError('')
    setSuccess('')
    setLoading(true)

    try {
      const response = await api.post('/register/', {
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password
      })

      console.log('Registration Response:', response.data)

      setSuccess('Registration successful! Redirecting to login...')

      setTimeout(() => {
        navigate('/login')
      }, 1500)

    } catch (err) {
      console.error('Registration Error:', err)
      console.error('Backend Response:', err.response?.data)

      const data = err.response?.data

      if (data) {
        if (typeof data === 'string') {
          setError(data)
        } else {
          setError(
            Object.entries(data)
              .map(([key, value]) => {
                const message = Array.isArray(value)
                  ? value.join(', ')
                  : typeof value === 'object'
                    ? JSON.stringify(value)
                    : value

                return `${key}: ${message}`
              })
              .join(' | ')
          )
        }
      } else {
        setError(err.message || 'Unable to connect to backend.')
      }

    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">

      <div className="auth-card">

        <Link to="/" className="auth-logo">
          Event<span>Ease.</span>
        </Link>

        <p className="auth-tag">GET STARTED</p>

        <h1>Create your account</h1>

        <p className="auth-subtitle">
          Join us and discover amazing events.
        </p>

        <form onSubmit={handleSubmit}>

          <label>Full Name</label>

          <input
            type="text"
            name="name"
            placeholder="Enter your full name"
            value={form.name}
            onChange={handleChange}
            required
          />

          <label>Email Address</label>

          <input
            type="email"
            name="email"
            placeholder="Enter your email"
            value={form.email}
            onChange={handleChange}
            required
          />

          <label>Password</label>

          <input
            type="password"
            name="password"
            placeholder="Create a password"
            value={form.password}
            onChange={handleChange}
            minLength={8}
            required
          />

          {error && (
            <p className="auth-error">
              {error}
            </p>
          )}

          {success && (
            <p style={{ color: 'green', marginTop: '12px' }}>
              {success}
            </p>
          )}

          <button
            className="auth-submit"
            type="submit"
            disabled={loading}
          >
            {loading ? 'Creating account...' : 'Create Account'}
          </button>

        </form>

        <p className="auth-switch">
          Already have an account?{' '}
          <Link to="/login">Login</Link>
        </p>

        <Link to="/" className="back-home">
          ← Back to Home
        </Link>

      </div>

    </div>
  )
}

export default Register
