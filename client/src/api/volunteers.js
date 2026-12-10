import { api } from './client.js'

const json = { 'Content-Type': 'application/json' }

// Volunteers and their roles
export const getVolunteers = (options) => api('/volunteers', options)
export const getVolunteerRoles = (options) => api('/volunteers/roles', options)

export const createVolunteer = (volunteer) =>
  api('/volunteers', { method: 'POST', headers: json, body: JSON.stringify(volunteer) })

export const updateVolunteer = (id, volunteer) =>
  api(`/volunteers/${id}`, { method: 'PUT', headers: json, body: JSON.stringify(volunteer) })

export const deleteVolunteer = (id) =>
  api(`/volunteers/${id}`, { method: 'DELETE' })