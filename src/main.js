import './style.css'

/* ---------- Mobile navigation ---------- */
const toggle = document.getElementById('navToggle')
const menu = document.getElementById('navMenu')
const header = document.getElementById('siteHeader')

function closeMenu() {
  if (!toggle || !menu) return
  toggle.setAttribute('aria-expanded', 'false')
  menu.classList.remove('is-open')
}

if (toggle && menu) {
  toggle.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') === 'true'
    toggle.setAttribute('aria-expanded', String(!open))
    menu.classList.toggle('is-open', !open)
  })

  menu.addEventListener('click', (event) => {
    if (event.target.closest('a')) closeMenu()
  })

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeMenu()
  })

  window.addEventListener('resize', () => {
    if (window.innerWidth > 900) closeMenu()
  })
}

/* ---------- Sticky header shadow ---------- */
if (header) {
  const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 12)
  onScroll()
  window.addEventListener('scroll', onScroll, { passive: true })
}

/* ---------- Footer year ---------- */
const year = document.getElementById('year')
if (year) year.textContent = String(new Date().getFullYear())

/* ---------- Estimate form ---------- */
const form = document.getElementById('estimateForm')
const status = document.getElementById('formStatus')
const success = document.getElementById('formSuccess')
const successText = document.getElementById('formSuccessText')
const refEl = document.getElementById('formRef')
const resetBtn = document.getElementById('formReset')
const submitBtn = document.getElementById('submitBtn')

const fields = ['name', 'phone', 'email', 'address', 'service']

function fieldEl(name) {
  return form?.querySelector(`[name="${name}"]`)
}

function setFieldError(name, message) {
  const input = fieldEl(name)
  if (!input) return
  const wrapper = input.closest('.field')
  const error = wrapper?.querySelector(`[data-error-for="${name}"]`)
  wrapper?.classList.toggle('is-invalid', Boolean(message))
  if (error) {
    error.textContent = message || ''
    error.hidden = !message
  }
  if (message) input.setAttribute('aria-invalid', 'true')
  else input.removeAttribute('aria-invalid')
}

function clearErrors() {
  fields.forEach((name) => setFieldError(name, ''))
  if (status) status.textContent = ''
}

function validate() {
  const data = new FormData(form)
  const errors = {}
  const name = String(data.get('name') || '').trim()
  const phone = String(data.get('phone') || '').replace(/\D/g, '')
  const email = String(data.get('email') || '').trim()
  const address = String(data.get('address') || '').trim()
  const service = String(data.get('service') || '').trim()

  if (name.length < 2) errors.name = 'Please enter your full name.'
  if (phone.length < 10) errors.phone = 'Enter a 10-digit phone number so we can call you.'
  if (email && !/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(email)) {
    errors.email = 'That email address looks incomplete.'
  }
  if (address.length < 5) errors.address = 'Add the property address so we can locate the roof.'
  if (!service) errors.service = 'Choose the service you need.'

  return errors
}

if (form) {
  form.addEventListener('submit', async (event) => {
    event.preventDefault()
    clearErrors()

    const errors = validate()
    const keys = Object.keys(errors)
    if (keys.length > 0) {
      keys.forEach((key) => setFieldError(key, errors[key]))
      const first = fieldEl(keys[0])
      first?.focus()
      if (status) status.textContent = 'Please correct the highlighted fields.'
      return
    }

    const payload = Object.fromEntries(new FormData(form).entries())
    if (submitBtn) {
      submitBtn.disabled = true
      submitBtn.textContent = 'Sending…'
    }

    try {
      const response = await fetch('/api/estimate', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const result = await response.json().catch(() => ({}))

      if (!response.ok || !result.ok) {
        if (result.errors) {
          Object.entries(result.errors).forEach(([key, message]) => setFieldError(key, message))
        }
        if (status) {
          status.textContent =
            result.message || 'Something went wrong. Please call us at (214) 555-0194.'
        }
        return
      }

      if (refEl) refEl.textContent = result.reference || '—'
      if (successText && result.name) {
        successText.textContent = `Thanks, ${result.name} — your request is in. A Lone Star Shield estimator will call you within one business hour to schedule your free inspection.`
      }
      form.hidden = true
      if (success) {
        success.hidden = false
        success.scrollIntoView({ block: 'center', behavior: 'smooth' })
      }
    } catch {
      if (status) {
        status.textContent =
          'We could not send that just now. Please call us at (214) 555-0194 and we will take your details.'
      }
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false
        submitBtn.textContent = 'Request My Free Estimate'
      }
    }
  })

  // Clear a field's error as soon as the homeowner edits it.
  form.addEventListener('input', (event) => {
    const name = event.target?.name
    if (fields.includes(name)) setFieldError(name, '')
  })
}

if (resetBtn) {
  resetBtn.addEventListener('click', () => {
    form.reset()
    clearErrors()
    if (success) success.hidden = true
    form.hidden = false
    fieldEl('name')?.focus()
  })
}
