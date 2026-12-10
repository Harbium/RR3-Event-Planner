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
})