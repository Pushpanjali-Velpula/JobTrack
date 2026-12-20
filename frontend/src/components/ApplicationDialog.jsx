import { useState } from 'react'
import { X } from 'lucide-react'
import api from '../api/client'

const statusOptions = ['Applied', 'Interview', 'Selected', 'Rejected']

const toDateInput = (value) => {
  if (!value) return ''
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '' : date.toISOString().slice(0, 10)
}

export default function ApplicationDialog({ application, onClose, onSaved }) {
  const [form, setForm] = useState(() => ({
    company: application?.company || '',
    role: application?.role || '',
    location: application?.location || '',
    applicationDate: toDateInput(application?.applicationDate) || new Date().toISOString().slice(0, 10),
    status: application?.status || 'Applied',
    interviewDate: toDateInput(application?.interviewDate),
    notes: application?.notes || '',
  }))
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const updateField = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')

    if (!form.company.trim() || !form.role.trim()) {
      setError('Company and role are required.')
      return
    }

    setSaving(true)
    const payload = {
      ...form,
      company: form.company.trim(),
      role: form.role.trim(),
      location: form.location.trim(),
      notes: form.notes.trim(),
      applicationDate: form.applicationDate || undefined,
      interviewDate: form.interviewDate || null,
    }

    try {
      if (application) {
        await api.put(`/api/jobs/${application._id}`, payload)
      } else {
        await api.post('/api/jobs', payload)
      }

      await onSaved()
      onClose()
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          'Unable to save this application. Please try again.',
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <div
      className="dialog-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) onClose()
      }}
    >
      <section aria-labelledby="application-dialog-title" aria-modal="true" className="application-dialog" role="dialog">
        <div className="dialog-header">
          <div>
            <span className="eyebrow">{application ? 'KEEP IT UP TO DATE' : 'NEW OPPORTUNITY'}</span>
            <h2 id="application-dialog-title">
              {application ? 'Edit application' : 'Add an application'}
            </h2>
          </div>
          <button aria-label="Close dialog" className="icon-button dialog-close" onClick={onClose} type="button">
            <X size={20} />
          </button>
        </div>

        <form className="application-form" onSubmit={handleSubmit} noValidate>
          <div className="form-grid">
            <div className="form-field">
              <label htmlFor="application-company">Company <span>*</span></label>
              <input
                autoFocus
                id="application-company"
                onChange={updateField('company')}
                placeholder="e.g. Northstar Labs"
                required
                value={form.company}
              />
            </div>
            <div className="form-field">
              <label htmlFor="application-role">Role <span>*</span></label>
              <input
                id="application-role"
                onChange={updateField('role')}
                placeholder="e.g. Product Designer"
                required
                value={form.role}
              />
            </div>
            <div className="form-field">
              <label htmlFor="application-location">Location</label>
              <input
                id="application-location"
                onChange={updateField('location')}
                placeholder="City, state or remote"
                value={form.location}
              />
            </div>
            <div className="form-field">
              <label htmlFor="application-date">Date applied</label>
              <input
                id="application-date"
                onChange={updateField('applicationDate')}
                type="date"
                value={form.applicationDate}
              />
            </div>
            <div className="form-field">
              <label htmlFor="application-status">Status</label>
              <select id="application-status" onChange={updateField('status')} value={form.status}>
                {statusOptions.map((status) => <option key={status} value={status}>{status}</option>)}
              </select>
            </div>
            <div className="form-field">
              <label htmlFor="application-interview-date">Interview date</label>
              <input
                id="application-interview-date"
                onChange={updateField('interviewDate')}
                type="date"
                value={form.interviewDate}
              />
            </div>
            <div className="form-field form-field-wide">
              <label htmlFor="application-notes">Notes</label>
              <textarea
                id="application-notes"
                onChange={updateField('notes')}
                placeholder="Add a reminder, contact, or next step…"
                rows="3"
                value={form.notes}
              />
            </div>
          </div>

          {error && <div className="form-alert" role="alert">{error}</div>}

          <div className="dialog-actions">
            <button className="button button-secondary" disabled={saving} onClick={onClose} type="button">
              Cancel
            </button>
            <button className="button button-primary" disabled={saving} type="submit">
              {saving ? 'Saving…' : application ? 'Save changes' : 'Add application'}
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}
