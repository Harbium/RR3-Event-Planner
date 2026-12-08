import { Router } from 'express'
import { supabase } from '../supabase.js'

const router = Router()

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

  if (error) return res.status(500).json({ error: error.message })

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

  if (error) return res.status(500).json({ error: error.message })
  res.json(data)
})

// POST /api/volunteers
router.post('/', async (req, res) => {
  const { name, email, phone } = req.body

  const { data: volunteer, error: volError } = await supabase
    .from('volunteers')
    .insert({ name })
    .select()
    .single()

  if (volError) return res.status(500).json({ error: volError.message })

  if (email || phone) {
    await supabase.from('volunteer_info').insert({
      volunteer_id: volunteer.volunteer_id,
      volunteer_contact_email: email || null,
      volunteer_contact_number: phone || null,
    })
  }

  res.status(201).json({
    volunteer_id: volunteer.volunteer_id,
    name,
    email: email || '',
    phone: phone || '',
  })
})

// PUT /api/volunteers/:id
router.put('/:id', async (req, res) => {
  const { id } = req.params
  const { name, email, phone } = req.body

  const { error: volError } = await supabase
    .from('volunteers')
    .update({ name })
    .eq('volunteer_id', id)

  if (volError) return res.status(500).json({ error: volError.message })

  await supabase
    .from('volunteer_info')
    .upsert({
      volunteer_id: id,
      volunteer_contact_email: email || null,
      volunteer_contact_number: phone || null,
    })

  res.json({ volunteer_id: id, name, email, phone })
})

// DELETE /api/volunteers/:id
router.delete('/:id', async (req, res) => {
  const { id } = req.params

  try {
    // Delete dependent records first
    await supabase.from('event_volunteers').delete().eq('volunteer_id', id)
    await supabase.from('volunteer_info').delete().eq('volunteer_id', id)

    // Then delete the volunteer
    const { error } = await supabase.from('volunteers').delete().eq('volunteer_id', id)

    if (error) throw error
    res.json({ success: true })
  } catch (err) {
    console.error('Delete error:', err)
    res.status(500).json({ error: err.message })
  }
})

export default router