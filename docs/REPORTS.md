# Reports

The reports page looks to answer the two main questions of our EMS: will we have the correct amount of meals for the next events, and how did previous events go?
The figures are worked out in `server/queries/reports.js` from three database views that each summarise one event:
`event_summary`, `event_meal_summary` and `event_dietary_demand`.

## Meals needed

For each of the next 8 events:
- **Expected people** is the predicted value saved onto the event. It is suggested on the event form from the last 4 events with that name at the venue, or the venue's last 8.
- **Meals needed for each dish** is expected people multiplied by that dish's share of bookings at the venue over the last 12 months, counting only the dishes on this event's menu. A venue with fewer than 50 of those bookings uses every venue's bookings instead.
- **May run short** means a dish's meals needed is more than its planned portions.

## event history

These figures cover finished events that started within the chosen range: the last month, 6 months, 12 months or all time. The charts group by week for the last month and by month otherwise, in UK time.

| Figure | Meaning |
|---|---|
| Prepared | Portions on the menu |
| Booked | Meals people chose when they registered |
| Eaten | Booked meals of people who were checked in |
| Food waste | (prepared - eaten) / prepared |
| Show rate | attended / registered |
| Events fully staffed | Events with as many volunteers booked as needed, out of the events that needed any |
| Dietary needs | The share of registrations with each requirement. People can have more than one, so the shares don't add up to 100% |

On the food chart, prepared minus booked is an unclaimed meal, and booked minus eaten is people who booked but didn't come.

**Events with nobody checked in.** An event with people registered but nobody checked in almost certainly had its check-in forgotten, and would read as 100% waste. It still counts as an event held, but it's left out of the attendance and food figures, and the page says how many there are.

## Limits

- Food waste is an estimate.
- The prediction is a simple average of recent events.