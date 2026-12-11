import { useState, useEffect } from 'react'
import { Link } from 'react-router'
import { fetchEvents } from '../api/events.js'
import PageLayout from '@/layouts/PageLayout'
import EventsList from '@/components/EventsList'
import { Button } from '@/components/ui/button'
import { StatusMessage } from '@/components/ui/status-message'

const PAGE_SIZE = 20

/**
 * AllEvents page
 * Upcoming events, a page at a time, shown as the same cards the dashboard uses.
 * SCRUM-79
 */

export default function AllEvents() {
  const [events, setEvents] = useState([])
  const [offset, setOffset] = useState(0)
  const [loading, setLoading] = useState(true)
  const [hasMore, setHasMore] = useState(true)
  const [error, setError] = useState(null)

  /** Current page number (1-based) */
  const page = Math.floor(offset / PAGE_SIZE) + 1


  /**
   * Loads one page of events from the API.
   * Uses limit + offset for pagination.
   */
  useEffect(() => {
    async function load() {
      setLoading(true)
      setError(null)
      try {
        const data = await fetchEvents({ limit: PAGE_SIZE, offset })
        const items = data.items || data || []
        setEvents(items)
        setHasMore(items.length === PAGE_SIZE)
      } catch (err) {
        console.error(err)
        setError(err.message || 'Could not load events')
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [offset])

  return (
    <PageLayout
      title="All events"
      back={{ to: '/', label: 'Back to events' }}
      actions={
        <Button nativeButton={false} render={<Link to="/events/new" />}>
          New event
        </Button>
      }
    >
      {loading && <StatusMessage type="loading" title="Loading events..." />}
      {error && <StatusMessage type="error" title="Could not load events">{error}</StatusMessage>}
      {!loading && !error && <EventsList events={events} />}

      <div className="flex items-center gap-3">
        <Button variant="outline" disabled={offset === 0 || loading} onClick={() => setOffset((o) => Math.max(0, o - PAGE_SIZE))}>
          Previous
        </Button>
        <span className="text-sm text-muted-foreground">Page {page}</span>
        <Button variant="outline" disabled={!hasMore || loading} onClick={() => setOffset((o) => o + PAGE_SIZE)}>
          Next
        </Button>
      </div>
    </PageLayout>
  )
}
