import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router";
import Dashboard from "./pages/Dashboard";
import EventInfomation from "./pages/EventInfo";
import StyleGuide from "./pages/StyleGuide";
import Volunteers from './pages/Volunteers'
import AllEvents from './pages/AllEvents'
import EventNew from "./pages/EventNew";
import EventEdit from "./pages/EventEdit";
import Venues from "./pages/Venues";

// Loaded only when someone opens /reports, so the charting library is not part of the main bundle.
const Reports = lazy(() => import("./components/Reports"));


export default function App() {
  return (
		<Suspense fallback={<p>Loading...</p>}>
			<Routes>
				<Route path="/" element={<Dashboard />} />
				<Route path="/events/new" element={<EventNew />} />
				<Route path="/events/:id/edit" element={<EventEdit />} />
				<Route path="/events/:id" element={<EventInfomation />} />
				<Route path="/reports" element={<Reports />} />
				<Route path="/style-guide" element={<StyleGuide />} />
				<Route path="/volunteers" element={<Volunteers />} />
				<Route path="/events" element={<AllEvents />} />
				<Route path="/venues" element={<Venues />} />
			</Routes>
		</Suspense>
	)
}
