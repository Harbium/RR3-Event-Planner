# Database scripts

SQL to run in the Supabase SQL editor. Run them in this order; every one is safe to run again.

| Script | What it does |
|---|---|
| `views.sql` | reporting views and indexes the API reads from |
| `security.sql` | turns row level security on for every table, so only the API's secret key can read or write |
| `reports.sql` | analysis views behind the report charts and the forecast (needs `views.sql`) |
| `checkin.sql` | walk-in and arrival-time columns, and the walk-in function. Run it **before** deploying an API that uses it |
| `venues.sql` | the `active` flag on venues (so a venue with events can be retired) and the venue summary view |

If an endpoint starts returning a server error after an update, check that every script has been run. The real error is printed in the API's terminal (for example `column ... does not exist`).

After adding any new **table**, run `security.sql` again so row level security covers it. New views and functions must revoke access from `anon` and `authenticated`, as the scripts above do.
