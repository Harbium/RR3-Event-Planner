import { Router } from 'express'
import { supabase } from '../supabase.js'

const router = Router()

// The database needs a contact email and number for every volunteer, so "not given" is stored as an empty string.
const clean = (value) => (typeof value === 'string' ? value.trim() : '')

// Ids in the address must be whole numbers.
const isId = (id) => /^\d+$/.test(id)

// GET /api/volunteers
router.get('/', async (req, res) => {
  const { data, error } = await supabase
    .from('volunteers')
    .select(`
      volunteer_id,
      name,
      volunteer_info (
        volunteer_contact_email,
        volunteer_contact_number
      )
    `)
    .order('name')

  if (error) {
    console.error(error)
    return res.status(500).json({ error: 'Could not load the volunteers' })
  }

  const volunteers = data.map(v => ({
    volunteer_id: v.volunteer_id,
    name: v.name,
    email: v.volunteer_info?.volunteer_contact_email || '',
    phone: v.volunteer_info?.volunteer_contact_number || '',
  }))

  res.json(volunteers)
})

// GET /api/volunteers/roles
router.get('/roles', async (req, res) => {
  const { data, error } = await supabase
    .from('volunteer_roles')
    .select('role_id, role_name, role_desc')
    .order('role_name')

  if (error) {
    console.error(error)
    return res.status(500).json({ error: 'Could not load the roles' })
  }
  res.json(data)
})

// POST /api/volunteers
router.post('/', async (req, res) => {
  const name = clean(req.body?.name)
  const email = clean(req.body?.email)
  const phone = clean(req.body?.phone)

  if (!name) return res.status(400).json({ error: 'Name is required' })

  const { data: volunteer, error: volError } = await supabase
    .from('volunteers')
    .insert({ name })
    .select()
    .single()

  if (volError) {
    console.error(volError)
    return res.status(500).json({ error: 'Could not add the volunteer' })
  }

  const { error: infoError } = await supabase.from('volunteer_info').insert({
    volunteer_id: volunteer.volunteer_id,
    volunteer_contact_email: email,
    volunteer_contact_number: phone,
  })

  if (infoError) {
    // Don't leave a volunteer behind without their contact row.
    console.error(infoError)
    await supabase.from('volunteers').delete().eq('volunteer_id', volunteer.volunteer_id)
    return res.status(500).json({ error: 'Could not add the volunteer' })
  }

  res.status(201).json({ volunteer_id: volunteer.volunteer_id, name, email, phone })
})

// PUT /api/volunteers/:id
router.put('/:id', async (req, res) => {
  const { id } = req.params
  if (!isId(id)) return res.status(400).json({ error: 'Volunteer id must be a whole number' })

  const name = clean(req.body?.name)
  const email = clean(req.body?.email)
  const phone = clean(req.body?.phone)

  if (!name) return res.status(400).json({ error: 'Name is required' })

  const { data: updated, error: volError } = await supabase
    .from('volunteers')
    .update({ name })
    .eq('volunteer_id', id)
    .select('volunteer_id')

  if (volError) {
    console.error(volError)
    return res.status(500).json({ error: 'Could not save the volunteer' })
  }
  if (updated.length === 0) return res.status(404).json({ error: 'Volunteer not found' })

  const { error: infoError } = await supabase
    .from('volunteer_info')
    .upsert({
      volunteer_id: id,
      volunteer_contact_email: email,
      volunteer_contact_number: phone,
    })

  if (infoError) {
    console.error(infoError)
    return res.status(500).json({ error: 'Could not save the contact details' })
  }

  res.json({ volunteer_id: Number(id), name, email, phone })
})

// DELETE /api/volunteers/:id
router.delete('/:id', async (req, res) => {
  const { id } = req.params
  if (!isId(id)) return res.status(400).json({ error: 'Volunteer id must be a whole number' })

  try {
    const { data: found, error: findError } = await supabase
      .from('volunteers')
      .select('volunteer_id')
      .eq('volunteer_id', id)

    if (findError) throw findError
    if (found.length === 0) return res.status(404).json({ error: 'Volunteer not found' })

    // Delete dependent records first
    for (const table of ['event_volunteers', 'volunteer_info']) {
      const { error } = await supabase.from(table).delete().eq('volunteer_id', id)
      if (error) throw error
    }

    // Then delete the volunteer
    const { error } = await supabase.from('volunteers').delete().eq('volunteer_id', id)
    if (error) throw error

    res.json({ success: true })
  } catch (err) {
    console.error('Delete error:', err)
    res.status(500).json({ error: 'Could not remove the volunteer' })
  }
})

export default router
