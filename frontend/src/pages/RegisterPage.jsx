import { useState } from 'react'
import { ArrowRight, BriefcaseBusiness, Eye, EyeOff, LockKeyhole, Mail, UserRound } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import useAuth from '../context/useAuth'

export default function RegisterPage() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' })
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const updateField = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')

    if (form.name.trim().length < 2) {
      setError('Your name must be at least 2 characters.')
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setError('Enter a valid email address.')
      return
    }
    if (form.password.length < 8) {
      setError('Your password must be at least 8 characters.')
      return
    }
    if (form.password !== form.confirmPassword) {
      setError('Your passwords do not match.')
      return
    }

    setLoading(true)
    try {
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
      })
      navigate('/dashboard', { replace: true })
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          'Unable to create your account. Check that the backend is running and try again.',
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
          <span className="eyebrow eyebrow-light">START WITH CLARITY</span>
          <h1>Your search, all in one place.</h1>
          <p>
            Build a simple, thoughtful system for every role you pursue and
            every conversation along the way.
          </p>
        </div>
        <div className="auth-brand-footer">
          <span className="brand-dot" />
          <span>One small step at a time</span>
        </div>
      </section>

      <section className="auth-form-panel">
        <div className="auth-form-wrap">
          <div className="auth-mobile-brand">
            <span className="brand-mark"><BriefcaseBusiness size={20} /></span>
            <span>JobTrack</span>
          </div>
          <span className="eyebrow">GET STARTED</span>
          <h2>Create your account</h2>
          <p className="auth-subtitle">A little structure makes a big difference.</p>

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <label className="field-label" htmlFor="register-name">Full name</label>
            <div className="input-with-icon">
              <UserRound size={18} aria-hidden="true" />
              <input
                autoComplete="name"
                id="register-name"
                onChange={updateField('name')}
                placeholder="Your name"
                required
                value={form.name}
              />
            </div>

            <label className="field-label" htmlFor="register-email">Email address</label>
            <div className="input-with-icon">
              <Mail size={18} aria-hidden="true" />
              <input
                autoComplete="email"
                id="register-email"
                onChange={updateField('email')}
                placeholder="you@example.com"
                required
                type="email"
                value={form.email}
              />
            </div>

            <label className="field-label" htmlFor="register-password">Password</label>
            <div className="input-with-icon">
              <LockKeyhole size={18} aria-hidden="true" />
              <input
                autoComplete="new-password"
                id="register-password"
                onChange={updateField('password')}
                placeholder="At least 8 characters"
                required
                type={showPassword ? 'text' : 'password'}
                value={form.password}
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

            <label className="field-label" htmlFor="register-confirm-password">Confirm password</label>
            <div className="input-with-icon">
              <LockKeyhole size={18} aria-hidden="true" />
              <input
                autoComplete="new-password"
                id="register-confirm-password"
                onChange={updateField('confirmPassword')}
                placeholder="Enter your password again"
                required
                type={showPassword ? 'text' : 'password'}
                value={form.confirmPassword}
              />
            </div>

            {error && <div className="form-alert" role="alert">{error}</div>}

            <button className="button button-primary auth-submit" disabled={loading} type="submit">
              {loading ? 'Creating account…' : 'Create account'}
              {!loading && <ArrowRight size={17} />}
            </button>
          </form>

          <p className="auth-switch">
            Already have an account? <Link to="/login">Sign in</Link>
          </p>
        </div>
        <p className="auth-legal">© {new Date().getFullYear()} JobTrack. Built for your next move.</p>
      </section>
    </main>
  )
}
