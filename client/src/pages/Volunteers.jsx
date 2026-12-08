import { useState, useEffect } from 'react'
import VolunteerForm from '../components/VolunteerForm'

export default function Volunteers() {
  const [volunteers, setVolunteers] = useState([])
  const [roles, setRoles] = useState([])
  const [editing, setEditing] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [loading, setLoading] = useState(true)

  // Fetch roles and volunteers on load
  useEffect(() => {
    async function load() {
      try {
        // Adjust these URLs to match your actual API routes
        const rolesRes = await fetch('/api/volunteer-roles')
        const volunteersRes = await fetch('/api/volunteers')

        if (rolesRes.ok) setRoles(await rolesRes.json())
        if (volunteersRes.ok) setVolunteers(await volunteersRes.json())
      } catch (err) {
        console.error('Failed to load volunteers', err)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  const handleSave = async (data) => {
    try {
      if (editing) {
        // PUT /api/volunteers/:id
        await fetch(`/api/volunteers/${editing.volunteer_id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data)
        })
        setVolunteers(volunteers.map(v => v.volunteer_id === editing.volunteer_id ? { ...v, ...data } : v))
      } else {
        // POST /api/volunteers
        const res = await fetch('/api/volunteers', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data)
        })
        const created = await res.json()
        setVolunteers([...volunteers, created])
      }
      setShowForm(false)
      setEditing(null)
    } catch (err) {
      alert('Save failed: ' + err.message)
    }
  }

  const handleDelete = async (id) => {
    if (!confirm('Remove this volunteer?')) return
    try {
      await fetch(`/api/volunteers/${id}`, { method: 'DELETE' })
      setVolunteers(volunteers.filter(v => v.volunteer_id !== id))
    } catch (err) {
      alert('Delete failed')
    }
  }

  if (loading) return <p>Loading volunteers...</p>

  return (
    <div style={{ padding: '1.5rem' }}>
      <h1>Volunteers</h1>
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
            <tr key={v.volunteer_id} style={{ borderBottom: '1px solid #eee' }}>
              <td style={{ padding: '0.5rem' }}>{v.name}</td>
              <td style={{ padding: '0.5rem' }}>{v.email || v.volunteer_contact_email}</td>
              <td style={{ padding: '0.5rem' }}>{v.phone || v.volunteer_contact_number}</td>
              <td style={{ padding: '0.5rem' }}>{roles.find(r => r.role_id === v.roleId)?.role_name || '-'}</td>
              <td style={{ padding: '0.5rem' }}>
                <button onClick={() => { setEditing(v); setShowForm(true) }}>Edit</button>
                {' '}
                <button onClick={() => handleDelete(v.volunteer_id)}>Delete</button>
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