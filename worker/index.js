// Shared lead validation for the estimate form.
// Used by both the Worker (Sites deploy) and the Vite dev API (vite.config.js).

export const SERVICES = [
  'Roof Repair',
  'Full Roof Replacement',
  'Storm Damage Inspection',
  'Gutter Installation',
  'Not sure — please inspect my roof',
]

const LIMITS = { name: 80, phone: 24, email: 120, address: 160, message: 2000 }
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i

function clean(value, max) {
  if (typeof value !== 'string') return ''
  return value.trim().replace(/\s+/g, ' ').slice(0, max)
}

function digitsOnly(value) {
  return value.replace(/\D/g, '')
}

/** Validates a submitted estimate request. Returns { status, payload, lead? }. */
export function validateEstimate(raw) {
  let input = {}
  if (typeof raw === 'string') {
    try {
      input = JSON.parse(raw)
    } catch {
      input = {}
    }
  } else if (raw && typeof raw === 'object') {
    input = raw
  }

  const name = clean(input.name, LIMITS.name)
  const phoneRaw = clean(input.phone, LIMITS.phone)
  const email = clean(input.email, LIMITS.email)
  const address = clean(input.address, LIMITS.address)
  const service = clean(input.service, 60)
  const message = clean(input.message, LIMITS.message)

  const errors = {}

  if (name.length < 2) errors.name = 'Please enter your full name.'
  if (digitsOnly(phoneRaw).length < 10) errors.phone = 'Enter a 10-digit phone number so we can call you.'
  if (email && !EMAIL_RE.test(email)) errors.email = 'That email address looks incomplete.'
  if (address.length < 5) errors.address = 'Add the property address so we can locate the roof.'
  if (!SERVICES.includes(service)) errors.service = 'Choose the service you need.'

  if (Object.keys(errors).length > 0) {
    return {
      status: 400,
      payload: { ok: false, message: 'Please correct the highlighted fields.', errors },
    }
  }

  const lead = {
    name,
    phone: phoneRaw,
    email: email || null,
    address,
    service,
    message: message || null,
    receivedAt: new Date().toISOString(),
  }

  const digits = digitsOnly(phoneRaw).slice(-4)
  const reference = `LS-${new Date().toISOString().slice(2, 10).replace(/-/g, '')}-${digits}`

  return {
    status: 200,
    payload: { ok: true, reference, name: name.split(' ')[0] },
    lead,
  }
}

export function json(payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
  })
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url)

    if (url.pathname === '/api/estimate') {
      if (request.method !== 'POST') {
        return json({ ok: false, message: 'Method not allowed.' }, 405)
      }

      let raw
      try {
        raw = await request.text()
      } catch {
        return json({ ok: false, message: 'Could not read the request.' }, 400)
      }

      const result = validateEstimate(raw)
      if (!result.payload.ok) return json(result.payload, result.status)

      // Leads are logged here; connect a mailbox or CRM to forward them.
      console.log('estimate-request', JSON.stringify(result.lead))
      return json({ ok: true, reference: result.payload.reference, name: result.payload.name })
    }

    // Freebuff Sites supplies the ASSETS binding for the built website.
    return env.ASSETS.fetch(request)
  },
}
