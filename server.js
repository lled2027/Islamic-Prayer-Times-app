import 'dotenv/config'
import express from 'express'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

let app = express()
const PORT = process.env.PORT

app.use(express.static(path.join(__dirname, 'public')))

// Proxy to AlAdhan API (avoids CORS, caches results)
const cache = new Map()

app.get('/api/timings/:date', async (req, res) => {
  const { date } = req.params
  const lat = req.query.lat || process.env.DEFAULT_LAT
  const lon = req.query.lon || process.env.DEFAULT_LON
  const method = req.query.method || '3' // 3 = ISNA

  const cacheKey = `${date}-${lat}-${lon}-${method}`
  if (cache.has(cacheKey)) return res.json(cache.get(cacheKey))

  try {
    const url = `https://api.aladhan.com/v1/timings/${date}?latitude=${lat}&longitude=${lon}&method=${method}`
    const r = await fetch(url)
    const data = await r.json()
    cache.set(cacheKey, data)
    res.json(data)
  } catch (e) {
    res.status(500).json({ error: 'Failed to fetch timings' })
  }
})

// Monthly calendar
app.get('/api/monthly/:date', async (req, res) => {
  const { date } = req.params
  const lat = req.query.lat || process.env.DEFAULT_LAT
  const lon = req.query.lon || process.env.DEFAULT_LON
  const method = req.query.method || '3'

  const cacheKey = `m-${date}-${lat}-${lon}-${method}`
  if (cache.has(cacheKey)) return res.json(cache.get(cacheKey))

  try {
    const url = `https://api.aladhan.com/v1/timingsByAddress/${date}?latitude=${lat}&longitude=${lon}&method=${method}`
    const r = await fetch(url)
    const data = await r.json()
    cache.set(cacheKey, data)
    res.json(data)
  } catch (e) {
    res.status(500).json({ error: 'Failed to fetch monthly timings' })
  }
})

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'))
})

app.listen(PORT, () => console.log(`🕌 Running at http://localhost:${PORT}`))   