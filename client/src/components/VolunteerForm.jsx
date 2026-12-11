import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

// The kit has no dropdown, so the role list borrows the kit Input's look.
const selectClass =
  'h-11 w-full min-w-0 rounded-md border border-input bg-background px-3 py-1 text-base shadow-xs transition-[color,box-shadow] outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:bg-input/30 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40'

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
    <Card>
      <CardHeader>
        <CardTitle>{initial.volunteer_id ? 'Edit volunteer' : 'Add volunteer'}</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="flex max-w-md flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="volunteer-name">Name (required)</Label>
            {/* focus moves here when the form opens, which also scrolls it into view */}
            <Input id="volunteer-name" value={name} onChange={(e) => setName(e.target.value)} required autoFocus />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="volunteer-email">Email</Label>
            <Input id="volunteer-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="volunteer-phone">Phone</Label>
            <Input id="volunteer-phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="volunteer-role">Role</Label>
            <select id="volunteer-role" className={selectClass} value={roleId} onChange={(e) => setRoleId(e.target.value)}>
              <option value="">Select role</option>
              {roles.map((r) => (
                <option key={r.role_id} value={r.role_id}>{r.role_name}</option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button type="submit">Save</Button>
            {onCancel && (
              <Button type="button" variant="outline" onClick={onCancel}>
                Cancel
              </Button>
            )}
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
