import { CircleAlert, CircleCheck, Info, LoaderCircle, TriangleAlert } from "lucide-react"
import { cn } from "cn"

// one look for every loading / empty / error / warning / success message
// always shows an icon and words, so it doesn't rely on colour
const types = {
  loading: { icon: LoaderCircle, box: "border-border bg-muted text-muted-foreground", spin: true },
  empty: { icon: Info, box: "border-border bg-muted text-muted-foreground" },
  error: { icon: CircleAlert, box: "border-(--status-danger) bg-(--status-danger-bg) text-(--status-danger)" },
  warning: { icon: TriangleAlert, box: "border-(--status-warning) bg-(--status-warning-bg) text-(--status-warning)" },
  success: { icon: CircleCheck, box: "border-(--status-ok) bg-(--status-ok-bg) text-(--status-ok)" },
}

function StatusMessage({ type = "empty", title, children, action, className }) {
  const { icon: Icon, box, spin } = types[type]

  return (
    <div
      role={type === "error" ? "alert" : "status"}
      className={cn("flex items-start gap-3 rounded-md border px-4 py-3", box, className)}
    >
      <Icon className={cn("mt-0.5 size-5 shrink-0", spin && "motion-safe:animate-spin")} aria-hidden="true" />
      <div className="flex-1">
        {title && <p className="font-semibold">{title}</p>}
        {children && <p className="text-sm">{children}</p>}
      </div>
      {action}
    </div>
  )
}

export { StatusMessage }