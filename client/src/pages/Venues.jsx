import { useState } from 'react'
import { fetchVenues } from '../api/venues.js'
import { useFetch } from '../hooks/useFetch.js'
import PageLayout from '@/layouts/PageLayout'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { StatusMessage } from '@/components/ui/status-message'
import { Card, CardTitle, CardContent, CardDescription, CardHeader } from '@/components/ui/card'

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`

// Venues page (R1.US8). Same layout as the other pages: back button, heading,
// then search and filter with visible labels, then one card per venue.
export default function Venues() {
  const [status, setStatus] = useState('all') // the ticket asks for every venue, so start with all of them
  const [search, setSearch] = useState('')

  const { data: venues, loading, error } = useFetch((opts) => fetchVenues({ status }, opts), [status])

  // search filters the list already loaded, by venue name, city or postcode
  const term = search.trim().toLowerCase()
  const visible = (venues ?? []).filter(
    (v) => !term || [v.name, v.city, v.postcode].some((field) => field?.toLowerCase().includes(term))
  )

  return (
    <PageLayout title="Venues" back={{ to: '/', label: 'Back to events' }}>
      {/* the controls stay on screen while the list loads, so typing is never interrupted */}
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex min-w-48 flex-1 flex-col gap-2">
          <Label htmlFor="venue-search">Search</Label>
          <Input
            id="venue-search"
            type="search"
            placeholder="Name, city or postcode"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="venue-status">Show</Label>
          <select
            id="venue-status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="h-11 rounded-md border border-input bg-background px-3 text-base"
          >
            <option value="all">All venues</option>
            <option value="active">Active venues</option>
            <option value="retired">Retired venues</option>
          </select>
        </div>
      </div>

      {loading && <StatusMessage type="loading" title="Loading venues..." />}
      {error && <StatusMessage type="error" title="Couldn't load venues">{error}</StatusMessage>}

      {venues && (
        <>
          <p aria-live="polite" className="text-sm text-muted-foreground">
            Showing {plural(visible.length, 'venue')}
          </p>

          {visible.length === 0 && (
            <StatusMessage type="empty" title="No venues match">
              Try a different search, or show all venues.
            </StatusMessage>
          )}

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visible.map((v) => (
              <Card key={v.id} className={v.active ? '' : 'bg-muted'}>
                <CardHeader>
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle>{v.name}</CardTitle>
                    {/* status in words, not colour alone */}
                    <Badge variant={v.active ? 'ready' : 'outline'}>{v.active ? 'Active' : 'Retired'}</Badge>
                  </div>
                  <CardDescription>{[v.street, v.city, v.postcode].filter(Boolean).join(', ')}</CardDescription>
                </CardHeader>
                <CardContent className="grid grid-cols-2 gap-3">
                  <div>
                    <p className="text-sm text-muted-foreground">Events</p>
                    <p className="text-2xl font-bold">{v.events}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Upcoming</p>
                    <p className="text-2xl font-bold">{v.upcomingEvents}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </>
      )}
    </PageLayout>
  )
}