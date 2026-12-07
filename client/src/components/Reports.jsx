import { Link } from 'react-router';
import { Button } from './ui/button';
import { Card, CardTitle, CardDescription, CardHeader } from './ui/card';
import AttendanceTrendChart from './reports/AttendanceTrendChart';
import RatesTrendChart from './reports/RatesTrendChart';
import VenueComparisonChart from './reports/VenueComparisonChart';
import ForecastAccuracyChart from './reports/ForecastAccuracyChart';
import ForecastBiasChart from './reports/ForecastBiasChart';
import MealDemandChart from './reports/MealDemandChart';
import MealWasteChart from './reports/MealWasteChart';
import DietaryTrendChart from './reports/DietaryTrendChart';
import DietaryByVenueChart from './reports/DietaryByVenueChart';
import VolunteerCoverageChart from './reports/VolunteerCoverageChart';
import UpcomingForecast from './reports/UpcomingForecast';
import { getReportOverview } from '../api/reports.js';
import { useFetch } from '../hooks/useFetch.js';
import { percent } from '../lib/format.js';

// A plain assembly of the report components, so there is one page to see them all.
// Each chart fetches its own data, so any of them can be used on any page on its own.
// Layout: headline numbers at the top (same as the dashboard), then each topic as a section.
// Charts sit two side by side on big screens and stack on phones and tablets.
export default function Reports() {
    const { data, loading, error } = useFetch(getReportOverview);

    const s = data?.summary;
    const stats = s && [
        { label: 'Events held', value: s.pastEvents },
        { label: 'Upcoming events', value: s.upcomingEvents },
        { label: 'Show rate', value: percent(s.pastAttended, s.pastRegistered) },
        { label: 'Volunteer slots filled', value: percent(s.pastVolunteersBooked, s.pastVolunteersNeeded) },
    ];

    return (
        <main className="mx-auto flex max-w-6xl flex-col gap-8 p-4">
            <div className="flex flex-col gap-3">
                <Button variant="outline" className="w-fit" nativeButton={false} render={<Link to="/" />}>
                    ← Back to events
                </Button>
                <h1>Reports</h1>
            </div>

            {loading && <p className="text-muted-foreground">Loading...</p>}
            {error && <p role="alert">Could not load reports: {error}</p>}

            {stats && (
                <section aria-label="Overview" className="flex flex-col gap-2">
                    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                        {stats.map((stat) => (
                            <Card key={stat.label}>
                                <CardHeader>
                                    <CardDescription>{stat.label}</CardDescription>
                                    <CardTitle style={{ fontSize: 'var(--text-stat)' }}>{stat.value}</CardTitle>
                                </CardHeader>
                            </Card>
                        ))}
                    </div>
                    <p className="text-sm text-muted-foreground">
                        {s.totalEvents} events in total. {s.pastAttended} of {s.pastRegistered} registered people attended.
                    </p>
                </section>
            )}

            <section className="flex flex-col gap-4">
                <h2>Coming up</h2>
                <UpcomingForecast />
            </section>

            <section className="flex flex-col gap-4">
                <h2>Attendance</h2>
                <AttendanceTrendChart />
                <div className="grid gap-4 lg:grid-cols-2">
                    <RatesTrendChart />
                    <VenueComparisonChart />
                </div>
            </section>

            <section className="flex flex-col gap-4">
                <h2>Forecasting</h2>
                <div className="grid gap-4 lg:grid-cols-2">
                    <ForecastAccuracyChart />
                    <ForecastBiasChart />
                </div>
            </section>

            <section className="flex flex-col gap-4">
                <h2>Meals</h2>
                <div className="grid gap-4 lg:grid-cols-2">
                    <MealDemandChart />
                    <MealWasteChart />
                </div>
            </section>

            <section className="flex flex-col gap-4">
                <h2>Dietary requirements</h2>
                <div className="grid gap-4 lg:grid-cols-2">
                    <DietaryTrendChart />
                    <DietaryByVenueChart />
                </div>
            </section>

            <section className="flex flex-col gap-4">
                <h2>Volunteers</h2>
                <VolunteerCoverageChart />
            </section>
        </main>
    );
}