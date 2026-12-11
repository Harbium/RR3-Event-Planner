import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

/**
 * Form for adding or editing a volunteer.
 * Fields match the schema: name, contact email, contact number.
 */
export default function VolunteerForm({ onSubmit, initial = {}, onCancel }) {
  const [name, setName] = useState(initial.name || '')
  const [email, setEmail] = useState(initial.email || '')
  const [phone, setPhone] = useState(initial.phone || '')

  const handleSubmit = (e) => {
    e.preventDefault()
    onSubmit({ name, email, phone })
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
