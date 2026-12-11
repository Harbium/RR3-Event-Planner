import { useState, useEffect } from 'react'
import VolunteerForm from '../components/VolunteerForm'
import PageLayout from '@/layouts/PageLayout'
import { Button } from '@/components/ui/button'
import { StatusMessage } from '@/components/ui/status-message'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table'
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

  const startAdding = () => {
    setEditing(null)
    setShowForm(true)
  }
  const closeForm = () => {
    setShowForm(false)
    setEditing(null)
  }

  return (
    <PageLayout title="Volunteers" back={{ to: '/', label: 'Back to events' }} actions={<Button onClick={startAdding}>Add volunteer</Button>}>
      {error && <StatusMessage type="error" title={error} />}

      {showForm && (
        <VolunteerForm
          key={editing ? idOf(editing) : 'new'}
          onSubmit={handleSave}
          initial={editing || {}}
          roles={roles}
          onCancel={closeForm}
        />
      )}

      {loading && <StatusMessage type="loading" title="Loading volunteers..." />}
      {!loading && volunteers.length === 0 && !error && <StatusMessage type="empty" title="No volunteers yet" />}

      {!loading && volunteers.length > 0 && (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Phone</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {volunteers.map((v) => (
              <TableRow key={idOf(v)}>
                <TableCell className="font-medium">{v.name}</TableCell>
                <TableCell>{v.email || v.volunteer_contact_email}</TableCell>
                <TableCell>{v.phone || v.volunteer_contact_number}</TableCell>
                <TableCell>{roleName(roles, v)}</TableCell>
                <TableCell>
                  <div className="flex justify-end gap-2">
                    <Button size="sm" variant="outline" aria-label={`Edit ${v.name}`} onClick={() => { setEditing(v); setShowForm(true) }}>
                      Edit
                    </Button>
                    <Button size="sm" variant="destructive" aria-label={`Delete ${v.name}`} onClick={() => handleDelete(idOf(v))}>
                      Delete
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </PageLayout>
  )
}
