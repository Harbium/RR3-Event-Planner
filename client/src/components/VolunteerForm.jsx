import { useState } from 'react'

/**
 * Form for adding or editing a volunteer.
 * Fields match the schema: name, contact email, contact number, role.
 */
export default function VolunteerForm({ onSubmit, initial = {}, roles = [], onCancel }) {
  const [name, setName] = useState(initial.name || '')
  const [email, setEmail] = useState(initial.email || '')
  const [phone, setPhone] = useState(initial.phone || '')
  const [roleId, setRoleId] = useState(initial.roleId || '')

  const handleSubmit = (e) => {
    e.preventDefault()
    onSubmit({ name, email, phone, roleId: roleId ? Number(roleId) : null })
  }

  return (
    <form onSubmit={handleSubmit} style={{ marginTop: '1rem', padding: '1rem', border: '1px solid #ccc', borderRadius: '8px' }}>
      <h3>{initial.volunteer_id ? 'Edit Volunteer' : 'Add Volunteer'}</h3>

      <div style={{ marginBottom: '0.5rem' }}>
        <label>Name *<br />
          <input value={name} onChange={e => setName(e.target.value)} required style={{ padding: '0.4rem', width: '100%', maxWidth: '300px' }} />
        </label>
      </div>

      <div style={{ marginBottom: '0.5rem' }}>
        <label>Email<br />
          <input type="email" value={email} onChange={e => setEmail(e.target.value)} style={{ padding: '0.4rem', width: '100%', maxWidth: '300px' }} />
        </label>
      </div>

      <div style={{ marginBottom: '0.5rem' }}>
        <label>Phone<br />
          <input value={phone} onChange={e => setPhone(e.target.value)} style={{ padding: '0.4rem', width: '100%', maxWidth: '300px' }} />
        </label>
      </div>

      <div style={{ marginBottom: '0.75rem' }}>
        <label>Role<br />
          <select value={roleId} onChange={e => setRoleId(e.target.value)} style={{ padding: '0.4rem', width: '100%', maxWidth: '300px' }}>
            <option value="">Select role</option>
            {roles.map(r => (
              <option key={r.role_id} value={r.role_id}>{r.role_name}</option>
            ))}
          </select>
        </label>
      </div>

      <button type="submit" style={{ backgroundColor: '#2563eb', color: 'white', border: 'none', padding: '0.5rem 1rem', borderRadius: '6px', marginRight: '0.5rem' }}>
        Save
      </button>
      {onCancel && (
        <button type="button" onClick={onCancel} style={{ padding: '0.5rem 1rem' }}>
          Cancel
        </button>
      )}
    </form>
  )
}