import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose,
} from "@/components/ui/dialog"

// meal plan screens for release 2 (R2.US6 create/edit/remove meal plans, R2.US7 cost per meal)
// plans:        [{ id, name, suits: [requirementIds], cost }]  cost in pounds, e.g. 1.85
// requirements: [{ id, name }]  same list as GET /dietary-requirements
// onSave(plan)  gets { id?, name, suits, cost } - no id means it's a new plan
// onRemove(id)
const pounds = (n) => `£${Number(n).toFixed(2)}`

export default function MealPlans({ plans, requirements, onSave, onRemove }) {
  const [editing, setEditing] = useState(null) // null = closed, {} = new plan, a plan = editing it
  const [removing, setRemoving] = useState(null)
  const nameOf = (id) => requirements.find((r) => r.id === id)?.name

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {plans.length} meal plan{plans.length === 1 ? "" : "s"}
        </p>
        <Button onClick={() => setEditing({})}>Add meal plan</Button>
      </div>

      {plans.length === 0 ? (
        <p className="text-muted-foreground">No meal plans yet. Add one to start building menus.</p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Meal</TableHead>
              <TableHead>Suits</TableHead>
              <TableHead>Cost per meal</TableHead>
              <TableHead><span className="sr-only">Actions</span></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {plans.map((p) => (
              <TableRow key={p.id}>
                <TableCell className="font-semibold">{p.name}</TableCell>
                <TableCell>
                  <div className="flex flex-wrap gap-1">
                    {p.suits.length === 0 && <span className="text-muted-foreground">No special diets</span>}
                    {p.suits.map((id) => <Badge key={id} variant="secondary">{nameOf(id)}</Badge>)}
                  </div>
                </TableCell>
                <TableCell>{pounds(p.cost)}</TableCell>
                <TableCell>
                  <div className="flex justify-end gap-2">
                    <Button size="sm" variant="outline" onClick={() => setEditing(p)}>
                      Edit<span className="sr-only"> {p.name}</span>
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => setRemoving(p)}>
                      Remove<span className="sr-only"> {p.name}</span>
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      {/* add / edit pop-up. key resets the form each time it opens */}
      <Dialog open={editing !== null} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent>
          {editing !== null && (
            <MealPlanForm
              key={editing.id ?? "new"}
              plan={editing}
              requirements={requirements}
              onSave={(plan) => { onSave?.(plan); setEditing(null) }}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* our own confirm pop-up instead of the browser's, so it matches the site and works with screen readers */}
      <Dialog open={removing !== null} onOpenChange={(open) => !open && setRemoving(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Remove {removing?.name}?</DialogTitle>
            <DialogDescription>It won't be offered on new events. Past events keep it in their reports.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>Keep it</DialogClose>
            <Button variant="destructive" onClick={() => { onRemove?.(removing.id); setRemoving(null) }}>
              Remove meal plan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function MealPlanForm({ plan, requirements, onSave }) {
  const [name, setName] = useState(plan.name ?? "")
  const [suits, setSuits] = useState(plan.suits ?? [])
  const [cost, setCost] = useState(plan.cost != null ? String(plan.cost) : "")

  const nameOk = name.trim().length >= 2
  const costOk = cost !== "" && Number(cost) >= 0
  const toggle = (id, checked) => setSuits(checked ? [...suits, id] : suits.filter((s) => s !== id))

  return (
    <>
      <DialogHeader>
        <DialogTitle>{plan.id ? `Edit ${plan.name}` : "Add meal plan"}</DialogTitle>
        <DialogDescription>Tick every diet this meal is safe for, so the walk-in form can suggest it.</DialogDescription>
      </DialogHeader>

      <div className="space-y-2">
        <Label htmlFor="meal-name">Meal name</Label>
        <Input id="meal-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Lentil stew" />
      </div>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Suitable for</legend>
        <div className="flex flex-wrap gap-x-5 gap-y-2">
          {requirements.map((r) => (
            <Label key={r.id} className="gap-2 font-normal">
              <Checkbox checked={suits.includes(r.id)} onCheckedChange={(c) => toggle(r.id, c)} />
              {r.name}
            </Label>
          ))}
        </div>
      </fieldset>

      <div className="space-y-2">
        <Label htmlFor="meal-cost">Cost per meal (£)</Label>
        <Input
          id="meal-cost"
          type="number"
          inputMode="decimal"
          min="0"
          step="0.01"
          value={cost}
          onChange={(e) => setCost(e.target.value)}
          aria-describedby="meal-cost-help"
          className="max-w-40"
        />
        <p id="meal-cost-help" className="text-sm text-muted-foreground">Used in the reports to show the cost of wasted meals.</p>
      </div>

      <DialogFooter>
        <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
        <Button
          disabled={!nameOk || !costOk}
          onClick={() => onSave({ ...(plan.id && { id: plan.id }), name: name.trim(), suits, cost: Number(cost) })}
        >
          Save meal plan
        </Button>
      </DialogFooter>
    </>
  )
}