import { useState } from 'react'
import { ArrowRight, BriefcaseBusiness, Eye, EyeOff, LockKeyhole, Mail } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import useAuth from '../context/useAuth'

export default function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Enter a valid email address.')
      return
    }

    if (!password) {
      setError('Enter your password.')
      return
    }

    setLoading(true)
    try {
      await login({ email: email.trim(), password })
      navigate(location.state?.from?.pathname || '/dashboard', { replace: true })
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          'Unable to sign in. Check that the backend is running and try again.',
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-brand-panel">
        <Link className="brand-lockup brand-lockup-light" to="/">
          <span className="brand-mark"><BriefcaseBusiness size={21} /></span>
          <span>JobTrack</span>
        </Link>
        <div className="auth-brand-copy">
          <span className="eyebrow eyebrow-light">YOUR NEXT CHAPTER</span>
          <h1>Make every application count.</h1>
          <p>
            Keep your search organized, stay on top of every opportunity, and
            move forward with confidence.
          </p>
        </div>
        <div className="auth-brand-footer">
          <span className="brand-dot" />
          <span>A clearer path to your next role</span>
        </div>
      </section>

      <section className="auth-form-panel">
        <div className="auth-form-wrap">
          <div className="auth-mobile-brand">
            <span className="brand-mark"><BriefcaseBusiness size={20} /></span>
            <span>JobTrack</span>
          </div>
          <span className="eyebrow">WELCOME BACK</span>
          <h2>Sign in to your account</h2>
          <p className="auth-subtitle">Pick up where your job search left off.</p>

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <label className="field-label" htmlFor="login-email">Email address</label>
            <div className="input-with-icon">
              <Mail size={18} aria-hidden="true" />
              <input
                autoComplete="email"
                id="login-email"
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                required
                type="email"
                value={email}
              />
            </div>

            <div className="field-label-row">
              <label className="field-label" htmlFor="login-password">Password</label>
            </div>
            <div className="input-with-icon">
              <LockKeyhole size={18} aria-hidden="true" />
              <input
                autoComplete="current-password"
                id="login-password"
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter your password"
                required
                type={showPassword ? 'text' : 'password'}
                value={password}
              />
              <button
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="icon-button password-toggle"
                onClick={() => setShowPassword((visible) => !visible)}
                type="button"
              >
                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>

            {error && <div className="form-alert" role="alert">{error}</div>}

            <button className="button button-primary auth-submit" disabled={loading} type="submit">
              {loading ? 'Signing in…' : 'Sign in'}
              {!loading && <ArrowRight size={17} />}
            </button>
          </form>

          <p className="auth-switch">
            New to JobTrack? <Link to="/register">Create an account</Link>
          </p>
        </div>
        <p className="auth-legal">© {new Date().getFullYear()} JobTrack. Built for your next move.</p>
      </section>
    </main>
  )
}
