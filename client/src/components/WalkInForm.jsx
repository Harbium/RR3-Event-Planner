import { useState } from 'react'

/**
 * WalkInForm
 * Form for adding a walk-in guest to an event.
 *
 * @param {Object} props
 * @param {string|number} props.eventId - The ID of the event
 * @param {Function} props.addWalkIn - Function from useCheckIn that creates the walk-in
 */
export default function WalkInForm({ eventId, addWalkIn }) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)


  /**
   * Handles form submission.
   * Builds the request body and calls addWalkIn.
   * Dietary is sent as an array of requirement IDs.
   */
  const handleSubmit = async (e) => {
    e.preventDefault()
    const form = new FormData(e.target)
    const body = {
        name: form.get('name'),
        dietary: form.get('dietary') ? [Number(form.get('dietary'))] : [],
    }

    setLoading(true)  // Shows "Adding..." on the button and disables it
    setError(null)  // Clears any previous error message
    try {
      await addWalkIn(body)  // Calls the API to actually create the walk-in guest
      e.target.reset()          // Clears the form fields
      alert(`Walk-in added: ${body.name}`)  // Shows a success popup
    } catch (err) {
        // If the API call fails, show the error message in red
      setError(err.message || 'Failed to add walk-in')
    } finally {
      setLoading(false)  // Re-enables the button (runs whether success or fail)
    }
  }

  return (
    <form onSubmit={handleSubmit} style={{ marginTop: '1.5rem', padding: '1rem', border: '1px solid #ccc', borderRadius: '8px' }}>
      <h3>Add Walk-in Guest</h3>
      {error && <p style={{ color: 'red' }}>{error}</p>}
      <div>
        <label>Name<br />
          <input name="name" required style={{ padding: '0.4rem', width: '100%', maxWidth: '300px' }} />
        </label>
      </div>
      <div style={{ marginTop: '0.5rem' }}>
        <label>Dietary requirement<br />
          <select name="dietary" style={{ padding: '0.4rem', width: '100%', maxWidth: '300px' }}>
            <option value="">None</option>
            <option value="1">Vegan</option>
            <option value="5">Vegetarian</option>
            <option value="6">Pescatarian</option>
            <option value="7">Halal</option>
            <option value="8">Kosher</option>
            <option value="9">Gluten free</option>
            <option value="10">Egg free</option>
            <option value="12">Dairy free</option>
            <option value="13">Peanut free</option>
            <option value="15">Nut free</option>
        </select>
        </label>
      </div>
      <button
        type="submit"
        disabled={loading}
        style={{
          marginTop: '0.75rem',
          backgroundColor: '#2563eb',
          color: 'white',
          border: 'none',
          padding: '0.5rem 1rem',
          borderRadius: '6px',
          cursor: 'pointer',
          fontWeight: '500'
        }}
      >
        {loading ? 'Adding...' : 'Add Walk-in'}
      </button>
    </form>
  )
}