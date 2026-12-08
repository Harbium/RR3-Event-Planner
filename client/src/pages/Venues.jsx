import {useState} from 'react'
import {fetchVenues} from '../api/venues.js'
import {useFetch} from '../hooks/useFetch.js'
import {Card, CardTitle, CardContent, CardDescription, CardHeader} from '../components/ui/card.jsx'

const inputClass = 'h-11 rounded-md border border-gray-300 bg-white px-3 text-base text-gray-900 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500'

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`

export default function Venues() {
    const [status, setStatus] = useState('all') // the ticket asks for every venue, so start with all of them
    const [search, setSearch] = useState('')

    const { data: venues, loading, error } = useFetch((opts) => fetchVenues({ status}, opts), [status])

    // search filters the list already loaded, by venue name, city or postcode
    const term = search.trim().toLowerCase()
    const visible = (venues ?? []).filter(
        (v) => !term || [v.name, v.city, v.postcode].some((field) => field?.toLowerCase().includes(term))
    )

    return (
        <>
        <h1>Venues</h1>
        
        {/* The controls stay on screen while list loads, so typing is never interrupted */}

        <div className="my-4 flex flex-wrap gap-3">
            <input
                type="search"
                aria-label="Search venues by name, city or postcode"
                placeholder="Search Venues"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className={`${inputClass} flex-1 min-w-48`}
                />
            <select
                aria-label="Show Venues"
                value={status}
                onChange={(e)  => setStatus(e.target.value)}
                className={inputClass}
            >
                <option value="all">All Venues</option>
                <option value="active">Active Venues</option>
                <option value="retired">Retired Venues</option>
            </select>
        </div>

        {loading && <p>Loading venues...</p>}
        {error && <p role="alert">Could not load venues: {error}</p>}

{venues && (
    <>
      <p aria-live="polite">{plural(visible.length, 'venue')}</p>

      {visible.length === 0 && <p>No venues match.</p>}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map((v) => (
          <Card key={v.id}>
            <CardHeader>
              <CardTitle>{v.name}</CardTitle>
              <CardDescription>{[v.street, v.city, v.postcode].filter(Boolean).join(', ')}</CardDescription>
            </CardHeader>
            <CardContent>
              {/* Status in words, not colour alone */}
              <p>{v.active ? 'Active' : 'Retired'}</p>
              <p>
                {plural(v.events, 'event')} in total, {v.upcomingEvents} upcoming
              </p>
            </CardContent>
          </Card>
        ))}
      </div>
    </>
  )}
</>
)
}
