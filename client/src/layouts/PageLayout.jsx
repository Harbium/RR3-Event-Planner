import { Link } from 'react-router'
import { Button } from '@/components/ui/button'

// The layout every page uses, taken from the designer's pages: a centred column, a back button,
// the page heading and the page's own buttons on the right.
//   back:    { to, label } for the back button. Leave it out on the dashboard.
//   actions: buttons to show beside the heading, such as "New event"
//   wide:    a wider column, for pages of charts
export default function PageLayout({ title, back, actions, wide = false, children }) {
  return (
    <main className={`mx-auto flex w-full flex-col gap-6 p-4 ${wide ? 'max-w-6xl' : 'max-w-5xl'}`}>
      {back && (
        <Button variant="outline" className="w-fit" nativeButton={false} render={<Link to={back.to} />}>
          ← {back.label}
        </Button>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1>{title}</h1>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
      {children}
    </main>
  )
}
