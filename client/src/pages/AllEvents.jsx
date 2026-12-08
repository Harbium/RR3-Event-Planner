import { useState, useEffect } from 'react'
import { Link } from 'react-router'
import { fetchEvents } from '../api/events.js'

const PAGE_SIZE = 20

/**
 * AllEvents page
 * Displays a paginated list of all events with Previous/Next navigation.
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
    <div style={{ padding: '1.5rem', maxWidth: '800px', margin: '0 auto' }}>
      <h1>All Events</h1>

      {loading && <p>Loading...</p>}
      {error && <p role="alert">{error}</p>}

      <ul style={{ listStyle: 'none', padding: 0 }}>
        {events.map(event => {
          const start = event.start || event.event_start_datetime
          const date = start
            ? new Date(start).toLocaleDateString('en-GB', {
                weekday: 'short',
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              })
            : ''
          return (
            <li
              key={event.event_id || event.id}
              style={{
                padding: '0.75rem 0',
                borderBottom: '1px solid #eee',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <div>
                <strong>{event.name}</strong>
                {date && <div style={{ color: '#555', fontSize: '0.9rem' }}>{date}</div>}
              </div>
              <Link to={`/events/${event.event_id || event.id}`}>View</Link>
            </li>
          )
        })}
      </ul>

      <div style={{ marginTop: '1.5rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
        <button
          disabled={offset === 0 || loading}
          onClick={() => setOffset(o => Math.max(0, o - PAGE_SIZE))}
          style={{
            padding: '0.5rem 1rem',
            backgroundColor: offset === 0 ? '#ccc' : '#2563eb',
            color: 'white',
            border: 'none',
            borderRadius: '6px',
            cursor: offset === 0 ? 'not-allowed' : 'pointer',
          }}
        >
          Previous
        </button>

        <span style={{ fontWeight: '500' }}>Page {page}</span>

        <button
          disabled={!hasMore || loading}
          onClick={() => setOffset(o => o + PAGE_SIZE)}
          style={{
            padding: '0.5rem 1rem',
            backgroundColor: !hasMore ? '#ccc' : '#2563eb',
            color: 'white',
            border: 'none',
            borderRadius: '6px',
            cursor: !hasMore ? 'not-allowed' : 'pointer',
          }}
        >
          Next
        </button>
      </div>
    </div>
  )
}