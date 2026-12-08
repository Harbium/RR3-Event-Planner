import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import {
  Dialog, DialogTrigger, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose,
} from "@/components/ui/dialog"

// pop-up for adding someone who turns up without booking (R1.US4)
// requirements: [{ id, name }]
// menu: [{ id, name, remaining, satisfies: [requirementIds] }] - same shape the check-in api sends
// onSave gets { name, dietary, mealId } - same shape POST /events/:id/walk-ins expects
export default function WalkInForm({ requirements = [], menu = [], onSave }) {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState("")
  const [dietary, setDietary] = useState([])
  const [mealId, setMealId] = useState(null)
  const [consent, setConsent] = useState(false)
  const [saving, setSaving] = useState(false) // from the dev's version: disables the button while saving
  const [error, setError] = useState(null) // from the dev's version: shows why a save failed

  // a meal is ok if it covers everything they ticked and there's some left
  const suits = (meal) => dietary.every((id) => meal.satisfies.includes(id))
  const canPick = (meal) => suits(meal) && meal.remaining > 0
  const anySuitable = menu.some(canPick)
  const chosen = menu.find((m) => m.id === mealId)

  function toggleDietary(id, checked) {
    const next = checked ? [...dietary, id] : dietary.filter((d) => d !== id)
    setDietary(next)
    // if their meal doesn't suit them any more, clear it
    if (chosen && !next.every((d) => chosen.satisfies.includes(d))) setMealId(null)
  }

  const nameOk = name.trim().length >= 2
  const canSave = nameOk && consent && (mealId !== null || !anySuitable)

  function reset() {
    setName("")
    setDietary([])
    setMealId(null)
    setConsent(false)
    setError(null)
  }

  function handleOpenChange(next) {
    setOpen(next)
    if (!next) reset()
  }

  // the dialog closes when the walk-in is saved, and stays open with a message if it fails
  async function save() {
    setSaving(true)
    setError(null)
    try {
      await onSave?.({ name: name.trim(), dietary, mealId })
      handleOpenChange(false)
    } catch (err) {
      setError(err.message || "Could not add the walk-in. Try again.")
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger render={<Button />}>+ Add walk-in</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add walk-in</DialogTitle>
          <DialogDescription>For someone who didn't book. They'll be checked in straight away.</DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          <Label htmlFor="walkin-name">First name or nickname</Label>
          <Input id="walkin-name" value={name} onChange={(e) => setName(e.target.value)} />
        </div>

        <div className="space-y-2">
          <Label>Any dietary needs or allergies?</Label>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            {requirements.map((r) => (
              <Label key={r.id} className="gap-2 font-normal">
                <Checkbox checked={dietary.includes(r.id)} onCheckedChange={(c) => toggleDietary(r.id, c)} />
                {r.name}
              </Label>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <Label>Meal</Label>
          <ToggleGroup
            className="flex-wrap"
            value={mealId === null ? [] : [String(mealId)]}
            onValueChange={(v) => setMealId(v.length ? Number(v[0]) : null)}
          >
            {menu.map((m) => (
              <ToggleGroupItem key={m.id} value={String(m.id)} disabled={!canPick(m)}>
                {m.name} ({m.remaining > 0 ? `${m.remaining} left` : "none left"})
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
          {!anySuitable && (
            <p role="alert" className="text-sm font-medium text-(--status-danger)">
              No suitable meal left. Check with the kitchen before checking them in.
            </p>
          )}
        </div>

        <Label className="items-start gap-2 font-normal">
          <Checkbox checked={consent} onCheckedChange={setConsent} />
          They're happy for us to save their name and dietary needs for today's event.
        </Label>

        {error && (
          <p role="alert" className="text-sm font-medium text-(--status-danger)">
            {error}
          </p>
        )}

        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
          <Button disabled={!canSave || saving} onClick={save}>
            {saving ? "Adding..." : "Add and check in"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}