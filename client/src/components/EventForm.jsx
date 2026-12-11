import { useRef, useState } from "react";
import { Button } from "./ui/button";
import { Card, CardTitle, CardContent, CardHeader } from "./ui/card";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { StatusMessage } from "./ui/status-message";
import { fetchLocations, fetchSuggestions } from "../api/events.js";
import { useFetch } from "../hooks/useFetch.js";
 
// The kit has no dropdown, so the venue list borrows the kit Input's look.
const selectClass =
  "h-11 w-full min-w-0 rounded-md border border-input bg-background px-3 py-1 text-base shadow-xs transition-[color,box-shadow] outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:bg-input/30 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40";
 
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
      <Label htmlFor={id} className="mb-2">{label}</Label>
      {children}
      {hint && <p className="mt-1 text-sm text-muted-foreground">{hint}</p>}
    </div>
  );
}
 
/**
 * One form for both screens.
 *   mode            'create' | 'edit'
 *   title           (optional) heading for the card; pages that have their own heading leave it out
 *   initialValues   { name, locationId, start, end, capacity, predicted, volunteersNeeded }, all strings;
 *                   start / end as "YYYY-MM-DDTHH:mm" in UK time
 *   submitLabel     e.g. "Create event" / "Save changes"
 *   onSubmit(body)  calls the API and returns its response ({ event, warnings }); rejects with a message
 *   onDone(event)   called once saved (after the organiser has seen any warnings)
 *   onCancel()      (optional) shows a Cancel button that calls this
 *   currentLocation (edit only) the event's venue, so it stays selectable even if it has since been retired
 */
export default function EventForm({ mode, title, initialValues, submitLabel, onSubmit, onDone, onCancel, currentLocation }) {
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
        <CardContent className="flex flex-col gap-4">
          <StatusMessage type="warning" title="Saved, with a warning">
            The event was saved, but it overlaps with other events at this venue:
          </StatusMessage>
          <ul className="list-disc pl-6 text-sm">
            {saved.warnings.map((w, i) => (
              <li key={i}>{warningText(w)}</li>
            ))}
          </ul>
          <Button className="w-fit" onClick={() => onDone(saved.event)}>Go to event</Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      {title && (
        <CardHeader>
          <CardTitle>{title}</CardTitle>
        </CardHeader>
      )}
      <CardContent>
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <Field id="event-name" label="Event name">
            <Input
              id="event-name"
              value={values.name}
              onChange={set("name")}
              onBlur={() => loadSuggestions(values)}
              autoComplete="off"
            />
          </Field>
 
          <Field id="event-venue" label="Venue">
            <select id="event-venue" className={selectClass} value={values.locationId} onChange={changeLocation}>
              <option value="">{locationsLoading ? "Loading venues..." : "Choose a venue"}</option>
              {options.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                  {l.city && `, ${l.city}`}
                </option>
              ))}
            </select>
            {locationsError && <StatusMessage type="error" className="mt-2" title="Could not load venues">{locationsError}</StatusMessage>}
          </Field>
 
          <Field id="event-start" label="Starts (UK time)">
            <Input id="event-start" type="datetime-local" value={values.start} onChange={set("start")} />
          </Field>
 
          <Field id="event-end" label="Ends (UK time)">
            <Input id="event-end" type="datetime-local" value={values.end} onChange={set("end")} />
          </Field>
 
          <Field id="event-capacity" label="Capacity" hint={mode === "edit" ? "Cannot be lower than the number already registered." : undefined}>
            <Input id="event-capacity" type="number" inputMode="numeric" min="1" value={values.capacity} onChange={setFigure("capacity")} />
          </Field>
 
          <Field id="event-predicted" label="Predicted attendance" hint={suggestion ?? undefined}>
            <Input id="event-predicted" type="number" inputMode="numeric" min="0" value={values.predicted} onChange={setFigure("predicted")} />
          </Field>
 
          <Field id="event-volunteers" label="Volunteers needed">
            <Input id="event-volunteers" type="number" inputMode="numeric" min="0" value={values.volunteersNeeded} onChange={setFigure("volunteersNeeded")} />
          </Field>
 
          {error && <StatusMessage type="error" title={error} />}
 
          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : submitLabel}
            </Button>
            {onCancel && (
              <Button type="button" variant="outline" onClick={onCancel}>
                Cancel
              </Button>
            )}
          </div>
        </form>
      </CardContent>
    </Card>
  );
}