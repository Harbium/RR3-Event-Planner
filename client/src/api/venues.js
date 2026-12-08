import {api} from './client.js'

// venues: [{ id, name, street, city, postcode, active, events, upcomingEvents }], ordered by name.
// status = 'active' | 'retired' | 'all'. Retired venues stay on past events and in the reports, 
// but are no longer offered when creating events. 

export const fetchVenues = ({ status = 'all'} = {}, options) => api(`/locations?status=${status}`, options)

