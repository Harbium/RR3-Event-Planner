import { useRef, useState } from "react";
import { Button } from "./ui/button";
import { Card, CardTitle, CardContent, CardHeader } from "./ui/card";
import { fetchLocations, fetchSuggestions } from "../api/events.js";
import { useFetch } from "../hooks/useFetch.js";
 
const inputClass =
  "w-full h-11 rounded-md border border-gray-300 bg-white px-3 text-base text-gray-900 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500";
 
const isWhole = (s, min) => s !== "" && Number.isInteger(Number(s)) && Number(s) >= min;
 
// The first problem found, as a plain message, or null. The server checks everything again.
function validate(v) {
  if (!v.name.trim()) return "Enter an event name.";
  if (!v.locationId) return "Choose a venue.";
  if (!v.start || !v.end) return "Enter a start and an end time.";
  if (v.end <= v.start) return "The end time must be after the start time.";
  if (!isWhole(v.capacity, 1)) return "Capacity must be a whole number above 0.";
  if (!isWhole(v.predicted, 0)) return "Predicted attendance must be a whole number, 0 or more.";
  if (Number(v.predicted) > Number(v.capacity)) return "Predicted attendance cannot be higher than capacity.";
  if (!isWhole(v.volunteersNeeded, 0)) return "Volunteers needed must be a whole number, 0 or more.";
  return null;
}
 
// Form values (all strings) -> what the API expects
const toPayload = (v) => ({
  name: v.name.trim(),
  locationId: Number(v.locationId),
  start: v.start,
  end: v.end,
  capacity: Number(v.capacity),
  predicted: Number(v.predicted),
  volunteersNeeded: Number(v.volunteersNeeded),
});
 
// A warning might be a plain string or an object with a message
const warningText = (w) => (typeof w === "string" ? w : w?.message ?? JSON.stringify(w));
 
function Field({ id, label, hint, children }) {
  return (
    <div>
      <label htmlFor={id} className="block mb-1 font-medium">{label}</label>
      {children}
      {hint && <p className="mt-1 text-sm text-gray-600">{hint}</p>}
    </div>
  );
}
 
/**
 * One form for both screens.
 *   mode            'create' | 'edit'
 *   title           heading for the card
 *   initialValues   { name, locationId, start, end, capacity, predicted, volunteersNeeded }, all strings;
 *                   start / end as "YYYY-MM-DDTHH:mm" in UK time
 *   submitLabel     e.g. "Create event" / "Save changes"
 *   onSubmit(body)  calls the API and returns its response ({ event, warnings }); rejects with a message
 *   onDone(event)   called once saved (after the organiser has seen any warnings)
 *   currentLocation (edit only) the event's venue, so it stays selectable even if it has since been retired
 */
export default function EventForm({ mode, title, initialValues, submitLabel, onSubmit, onDone, currentLocation }) {
  const [values, setValues] = useState(initialValues);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(null); // the response, when it came back with warnings
  const [suggestion, setSuggestion] = useState(null); // the explanation shown under the figures
  const touched = useRef({}); // figures the organiser has typed themselves, which suggestions must not overwrite
 
  const { data: locations, loading: locationsLoading, error: locationsError } = useFetch(
    (opts) => fetchLocations(opts),
    []
  );
 
  // Active venues, plus this event's own venue if it has been retired since
  const venues = locations ?? [];
  const options =
    currentLocation && !venues.some((l) => l.id === currentLocation.id) ? [...venues, currentLocation] : venues;
 
  const set = (field) => (e) => setValues((cur) => ({ ...cur, [field]: e.target.value }));
 
  // The three figures are marked as touched when typed in, so a later suggestion leaves them alone
  const setFigure = (field) => (e) => {
    touched.current[field] = true;
    set(field)(e);
  };
 
  // New events only: prefill capacity, predicted and volunteers from history. A nicety, so failures are ignored.
  async function loadSuggestions(next) {
    if (mode !== "create" || !next.locationId) return;
    try {
      const s = await fetchSuggestions({
        locationId: next.locationId,
        name: next.name.trim(),
        capacity: next.capacity,
      });
      const typed = touched.current;
      setSuggestion(s.message + (s.rough ? " This is a rough guide: there is little history." : ""));
      setValues((cur) => {
        const out = { ...cur };
        for (const field of ["capacity", "predicted", "volunteersNeeded"]) {
          if (s[field] != null && !typed[field]) out[field] = String(s[field]);
        }
        return out;
      });
    } catch {
      /* no suggestion; the organiser fills the figures in */
    }
  }
 
  function changeLocation(e) {
    const next = { ...values, locationId: e.target.value };
    setValues(next);
    loadSuggestions(next);
  }
 
  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
 
    const problem = validate(values);
    if (problem) return setError(problem);
 
    let payload = toPayload(values);
    if (mode === "edit") {
      // send only what changed, so untouched fields (and their checks) are left alone
      const before = toPayload(initialValues);
      payload = Object.fromEntries(Object.entries(payload).filter(([key, value]) => value !== before[key]));
      if (Object.keys(payload).length === 0) return setError("No changes to save.");
    }
 
    setSaving(true);
    try {
      const result = await onSubmit(payload);
      if (result.warnings?.length) setSaved(result); // saved, but the organiser should read this first
      else onDone(result.event);
    } catch (err) {
      setError(err.message || "Could not save the event.");
    } finally {
      setSaving(false);
    }
  }
 
  // The event is saved, but other events at the venue overlap: show them and let the organiser carry on
  if (saved) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Saved, with a warning</CardTitle>
        </CardHeader>
        <CardContent>
          <p>The event was saved, but it overlaps with:</p>
          <ul>
            {saved.warnings.map((w, i) => (
              <li key={i}>{warningText(w)}</li>
            ))}
          </ul>
          <Button onClick={() => onDone(saved.event)}>Go to event</Button>
        </CardContent>
      </Card>
    );
  }
 
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <Field id="event-name" label="Event name">
            <input
              id="event-name"
              className={inputClass}
              value={values.name}
              onChange={set("name")}
              onBlur={() => loadSuggestions(values)}
              autoComplete="off"
            />
          </Field>
 
          <Field id="event-venue" label="Venue">
            <select id="event-venue" className={inputClass} value={values.locationId} onChange={changeLocation}>
              <option value="">{locationsLoading ? "Loading venues..." : "Choose a venue"}</option>
              {options.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                  {l.city && `, ${l.city}`}
                </option>
              ))}
            </select>
            {locationsError && <p role="alert">Could not load venues: {locationsError}</p>}
          </Field>
 
          <Field id="event-start" label="Starts (UK time)">
            <input id="event-start" type="datetime-local" className={inputClass} value={values.start} onChange={set("start")} />
          </Field>
 
          <Field id="event-end" label="Ends (UK time)">
            <input id="event-end" type="datetime-local" className={inputClass} value={values.end} onChange={set("end")} />
          </Field>
 
          <Field id="event-capacity" label="Capacity" hint={mode === "edit" ? "Cannot be lower than the number already registered." : undefined}>
            <input id="event-capacity" type="number" inputMode="numeric" min="1" className={inputClass} value={values.capacity} onChange={setFigure("capacity")} />
          </Field>
 
          <Field id="event-predicted" label="Predicted attendance" hint={suggestion ?? undefined}>
            <input id="event-predicted" type="number" inputMode="numeric" min="0" className={inputClass} value={values.predicted} onChange={setFigure("predicted")} />
          </Field>
 
          <Field id="event-volunteers" label="Volunteers needed">
            <input id="event-volunteers" type="number" inputMode="numeric" min="0" className={inputClass} value={values.volunteersNeeded} onChange={setFigure("volunteersNeeded")} />
          </Field>
 
          {error && <p role="alert">{error}</p>}
 
          <Button type="submit" disabled={saving}>
            {saving ? "Saving..." : submitLabel}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}