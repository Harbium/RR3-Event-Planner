-- Removes the database views the old reports and the venues screen used. Run once in the Supabase SQL editor
-- (safe to re-run). Nothing reads them any more: the reports are worked out from event_summary,
-- event_meal_summary and event_dietary_demand. Views hold no data, so dropping them loses nothing.
drop view if exists
  public.report_forecast_accuracy_quarterly,
  public.report_attendance_backtest,
  public.forecast_inputs,
  public.forecast_venue_meal_share,
  public.forecast_venue_dietary_share,
  public.report_monthly,
  public.report_venue_performance,
  public.report_meal_monthly,
  public.report_dietary_monthly,
  public.report_dietary_venue,
  public.report_overview,
  public.report_by_location,
  public.report_dietary_summary,
  public.venue_summary;
