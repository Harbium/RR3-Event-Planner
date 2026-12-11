import request from 'supertest'
import app from '../index.js'

describe('API Tests', () => {

  // Health
  describe('GET /api/health', () => {
    it('returns 200 and confirms server is working', async () => {
      const res = await request(app).get('/api/health')
      expect(res.status).toBe(200)
    })
  })

  // Events
  describe('Events', () => {
    it('GET /api/events returns 200 and a list', async () => {
      const res = await request(app).get('/api/events')
      expect(res.status).toBe(200)
      expect(res.body).toBeDefined()
    })

    it('GET /api/events?limit=5&offset=0 supports pagination', async () => {
      const res = await request(app).get('/api/events?limit=5&offset=0')
      expect(res.status).toBe(200)
    })

    it('GET /api/events/1 returns a single event', async () => {
      const res = await request(app).get('/api/events/1')
      expect([200, 404]).toContain(res.status) // 404 is ok if event 1 doesn't exist
    })

    it('GET /api/events/abc returns an error', async () => {
      const res = await request(app).get('/api/events/abc')
      expect(res.status).toBeGreaterThanOrEqual(400)
    })

    it('GET /api/events/1/attendees returns attendees or 404', async () => {
      const res = await request(app).get('/api/events/1/attendees')
      expect([200, 404]).toContain(res.status)
    })
  })

  // Reports
  describe('Reports', () => {
    it('GET /api/reports/summary returns the headline numbers', async () => {
    const res = await request(app).get('/api/reports/summary')
    expect(res.status).toBe(200)
    expect(res.body).toHaveProperty('headline')
    })
  })

  // Volunteers
  describe('Volunteers', () => {
    it('GET /api/volunteers returns a list', async () => {
      const res = await request(app).get('/api/volunteers')
      expect(res.status).toBe(200)
      expect(Array.isArray(res.body)).toBe(true)
    })

    it('GET /api/volunteers/roles returns roles', async () => {
      const res = await request(app).get('/api/volunteers/roles')
      expect(res.status).toBe(200)
    })
  })

  // Check-in / Walk-in (basic)
  describe('Check-in', () => {
    it('GET /api/events/1/checkin returns check-in data or 404', async () => {
      const res = await request(app).get('/api/events/1/checkin')
      expect([200, 404]).toContain(res.status)
    })
  })

  // ---- Added: at least one test for every endpoint ----------------------------------------------------------------
  // These run against whichever database the server is set up for, which may be the live one, so they leave nothing
  // behind. Events, check-ins and walk-ins are tested through requests the API refuses (bad input, unknown ids, a
  // finished event), which write nothing. The volunteer tests remove the volunteer they add.
  const MISSING = 999999999 // an id that does not exist

  describe('Events: filters, suggestions, creating and editing', () => {
    let finished // a finished event
    let venue // an active venue

    beforeAll(async () => {
      finished = (await request(app).get('/api/events?when=past&limit=1')).body.items[0].id
      venue = (await request(app).get('/api/locations')).body[0].id
    })

    it('GET /api/events?when=past returns a page of events and the total', async () => {
      const res = await request(app).get('/api/events?when=past&limit=3')
      expect(res.status).toBe(200)
      expect(res.body.items.length).toBeLessThanOrEqual(3)
      expect(res.body).toHaveProperty('total')
    })

    it('GET /api/events?when=soon is refused', async () => {
      const res = await request(app).get('/api/events?when=soon')
      expect(res.status).toBe(400)
    })

    it('GET /api/events/:id for an event that does not exist returns 404', async () => {
      const res = await request(app).get(`/api/events/${MISSING}`)
      expect(res.status).toBe(404)
    })

    it('GET /api/events/suggestions gives starting figures for a venue', async () => {
      const res = await request(app).get(`/api/events/suggestions?locationId=${venue}`)
      expect(res.status).toBe(200)
      expect(res.body).toHaveProperty('capacity')
      expect(res.body).toHaveProperty('predicted')
    })

    it('GET /api/events/suggestions without a venue is refused', async () => {
      const res = await request(app).get('/api/events/suggestions')
      expect(res.status).toBe(400)
    })

    it('POST /api/events without the required fields is refused', async () => {
      const res = await request(app).post('/api/events').send({})
      expect(res.status).toBe(400)
      expect(res.body.error).toBeDefined()
    })

    it('PATCH /api/events/:id on a finished event is refused', async () => {
      const res = await request(app).patch(`/api/events/${finished}`).send({ capacity: 50 })
      expect(res.status).toBe(409)
    })

    it('PATCH /api/events/:id for an event that does not exist returns 404', async () => {
      const res = await request(app).patch(`/api/events/${MISSING}`).send({ capacity: 50 })
      expect(res.status).toBe(404)
    })
  })

  describe('Check-in and walk-ins: what the API refuses', () => {
    let event // a finished event that people registered for
    let attendee // someone registered for it

    beforeAll(async () => {
      const past = (await request(app).get('/api/events?when=past&limit=20')).body.items
      event = past.find((e) => e.registered > 0).id
      attendee = (await request(app).get(`/api/events/${event}/attendees`)).body[0].id
    })

    it('PATCH a check-in with attended not true or false is refused', async () => {
      const res = await request(app).patch(`/api/events/${event}/attendees/${attendee}`).send({ attended: 'yes' })
      expect(res.status).toBe(400)
    })

    it('PATCH a check-in for someone not registered for the event returns 404', async () => {
      const res = await request(app).patch(`/api/events/${event}/attendees/${MISSING}`).send({ attended: true })
      expect(res.status).toBe(404)
    })

    it('POST a walk-in with no name is refused', async () => {
      const res = await request(app).post(`/api/events/${event}/walk-ins`).send({})
      expect(res.status).toBe(400)
    })

    it('POST a walk-in for an event that does not exist returns 404', async () => {
      const res = await request(app).post(`/api/events/${MISSING}/walk-ins`).send({ name: 'Nobody' })
      expect(res.status).toBe(404)
    })
  })

  describe('Venues and dietary requirements', () => {
    it('GET /api/locations returns the venues', async () => {
      const res = await request(app).get('/api/locations')
      expect(res.status).toBe(200)
      expect(res.body[0]).toHaveProperty('id')
      expect(res.body[0]).toHaveProperty('name')
    })

    it('GET /api/locations?status=bad is refused', async () => {
      const res = await request(app).get('/api/locations?status=bad')
      expect(res.status).toBe(400)
    })

    it('GET /api/dietary-requirements returns the list', async () => {
      const res = await request(app).get('/api/dietary-requirements')
      expect(res.status).toBe(200)
      expect(res.body[0]).toHaveProperty('id')
      expect(res.body[0]).toHaveProperty('name')
    })
  })

  describe('Volunteers: add, change and remove', () => {
    let id = null // the test volunteer, while they exist

    // if a test fails half way, still remove the test volunteer
    afterAll(async () => {
      if (id) await request(app).delete(`/api/volunteers/${id}`)
    })

    it('POST /api/volunteers without a name is refused', async () => {
      const res = await request(app).post('/api/volunteers').send({})
      expect(res.status).toBe(400)
    })

    it('POST /api/volunteers adds a volunteer', async () => {
      const res = await request(app).post('/api/volunteers').send({ name: 'Test Volunteer (jest)', email: 'jest@example.com' })
      expect(res.status).toBe(201)
      expect(res.body.name).toBe('Test Volunteer (jest)')
      id = res.body.volunteer_id
    })

    it('PUT /api/volunteers/:id changes them', async () => {
      const res = await request(app).put(`/api/volunteers/${id}`).send({ name: 'Test Volunteer (jest)', phone: '07700 900000' })
      expect(res.status).toBe(200)
      expect(res.body.phone).toBe('07700 900000')
    })

    it('DELETE /api/volunteers/:id removes them', async () => {
      const res = await request(app).delete(`/api/volunteers/${id}`)
      expect(res.status).toBe(200)
      const again = await request(app).put(`/api/volunteers/${id}`).send({ name: 'Test Volunteer (jest)' })
      expect(again.status).toBe(404)
      id = null
    })

    it('PUT /api/volunteers/abc is refused', async () => {
      const res = await request(app).put('/api/volunteers/abc').send({ name: 'x' })
      expect(res.status).toBe(400)
    })

    it('DELETE /api/volunteers/:id for a volunteer who does not exist returns 404', async () => {
      const res = await request(app).delete(`/api/volunteers/${MISSING}`)
      expect(res.status).toBe(404)
    })
  })

  // The report tests read every event, so they get more time than jest's default 5 seconds.
  describe('Reports: date ranges and the next events', () => {
    it('GET /api/reports/summary?range=1m groups the charts by week', async () => {
      const res = await request(app).get('/api/reports/summary?range=1m')
      expect(res.status).toBe(200)
      expect(res.body.by).toBe('week')
    }, 20000)

    it('GET /api/reports/summary?range=all groups the charts by month', async () => {
      const res = await request(app).get('/api/reports/summary?range=all')
      expect(res.status).toBe(200)
      expect(res.body.by).toBe('month')
    }, 20000)

    it('GET /api/reports/summary?range=bad is refused', async () => {
      const res = await request(app).get('/api/reports/summary?range=bad')
      expect(res.status).toBe(400)
    })

    it('GET /api/reports/next-events returns the next events', async () => {
      const res = await request(app).get('/api/reports/next-events?limit=3')
      expect(res.status).toBe(200)
      expect(res.body.items.length).toBeLessThanOrEqual(3)
      expect(res.body.items[0]).toHaveProperty('expectedMeals')
    }, 20000)

    it('GET /api/reports/next-events?limit=0 is refused', async () => {
      const res = await request(app).get('/api/reports/next-events?limit=0')
      expect(res.status).toBe(400)
    })
  })
})
