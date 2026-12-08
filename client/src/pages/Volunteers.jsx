import { useState, useEffect } from 'react'
import VolunteerForm from '../components/VolunteerForm'
import {
  getVolunteers, getVolunteerRoles, createVolunteer, updateVolunteer, deleteVolunteer,
} from '../api/volunteers.js'

// the lists may arrive as a plain array or as { items }, so accept both
const asList = (data) => (Array.isArray(data) ? data : data?.items ?? [])

// the field names differ between versions of the endpoint, so read either one
const idOf = (v) => v.volunteer_id ?? v.id
const roleName = (roles, v) => {
  const role = roles.find((r) => (r.role_id ?? r.id) === (v.roleId ?? v.role_id))
  return role?.role_name ?? role?.name ?? '-'
}

export default function Volunteers() {
  const [volunteers, setVolunteers] = useState([])
  const [roles, setRoles] = useState([])
  const [editing, setEditing] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // Fetch roles and volunteers on load
  useEffect(() => {
    const controller = new AbortController()
    async function load() {
      try {
        const [roleList, volunteerList] = await Promise.all([
          getVolunteerRoles({ signal: controller.signal }),
          getVolunteers({ signal: controller.signal }),
        ])
        setRoles(asList(roleList))
        setVolunteers(asList(volunteerList))
      } catch (err) {
        if (err.name !== 'AbortError') setError(err.message || 'Failed to load volunteers')
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }
    load()
    return () => controller.abort()
  }, [])

  const handleSave = async (data) => {
    setError(null)
    try {
      if (editing) {
        await updateVolunteer(idOf(editing), data)
        setVolunteers(volunteers.map(v => idOf(v) === idOf(editing) ? { ...v, ...data } : v))
      } else {
        const created = await createVolunteer(data)
        setVolunteers([...volunteers, created])
      }
      setShowForm(false)
      setEditing(null)
    } catch (err) {
      setError('Save failed: ' + err.message)
    }
  }

  const handleDelete = async (id) => {
    if (!confirm('Remove this volunteer?')) return
    setError(null)
    try {
      await deleteVolunteer(id)
      setVolunteers(volunteers.filter(v => idOf(v) !== id))
    } catch (err) {
      setError('Delete failed: ' + err.message)
    }
  }

  if (loading) return <p>Loading volunteers...</p>

  return (
    <div style={{ padding: '1.5rem' }}>
      <h1>Volunteers</h1>
      {error && <p role="alert" style={{ color: '#b91c1c' }}>{error}</p>}
      <button onClick={() => { setEditing(null); setShowForm(true) }} style={{ marginBottom: '1rem', backgroundColor: '#2563eb', color: 'white', border: 'none', padding: '0.5rem 1rem', borderRadius: '6px' }}>
        Add Volunteer
      </button>

      {showForm && (
        <VolunteerForm
          onSubmit={handleSave}
          initial={editing || {}}
          roles={roles}
          onCancel={() => { setShowForm(false); setEditing(null) }}
        />
      )}

      <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: '1rem' }}>
        <thead>
          <tr style={{ borderBottom: '2px solid #ccc' }}>
            <th style={{ textAlign: 'left', padding: '0.5rem' }}>Name</th>
            <th style={{ textAlign: 'left', padding: '0.5rem' }}>Email</th>
            <th style={{ textAlign: 'left', padding: '0.5rem' }}>Phone</th>
            <th style={{ textAlign: 'left', padding: '0.5rem' }}>Role</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {volunteers.map(v => (
            <tr key={idOf(v)} style={{ borderBottom: '1px solid #eee' }}>
              <td style={{ padding: '0.5rem' }}>{v.name}</td>
              <td style={{ padding: '0.5rem' }}>{v.email || v.volunteer_contact_email}</td>
              <td style={{ padding: '0.5rem' }}>{v.phone || v.volunteer_contact_number}</td>
              <td style={{ padding: '0.5rem' }}>{roleName(roles, v)}</td>
              <td style={{ padding: '0.5rem' }}>
                <button onClick={() => { setEditing(v); setShowForm(true) }}>Edit</button>
                {' '}
                <button onClick={() => handleDelete(idOf(v))}>Delete</button>
              </td>
            </tr>
          ))}
          {volunteers.length === 0 && (
            <tr><td colSpan="5" style={{ padding: '1rem', color: '#666' }}>No volunteers yet</td></tr>
          )}
        </tbody>
      </table>
    </div>
  )
}