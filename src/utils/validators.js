export function validateDetails({ name, email, phone }) {
  const errors = {}
  if (name.trim().length < 2) errors.name = 'Please enter your full name.'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) errors.email = 'Please enter a valid email address.'
  const digits = phone.replace(/\D/g, '')
  const ten = digits.length === 12 && digits.startsWith('91') ? digits.slice(2) : digits
  if (!/^[6-9]\d{9}$/.test(ten)) errors.phone = 'Please enter a valid 10-digit mobile number.'
  return errors
}

const KEY = 'nf_profile'
export function loadProfile() {
  try {
    const p = JSON.parse(localStorage.getItem(KEY))
    if (p && typeof p === 'object') return { name: p.name || '', email: p.email || '', phone: p.phone || '' }
  } catch { /* ignore */ }
  return { name: '', email: '', phone: '' }
}
export function saveProfile({ name, email, phone }) {
  try { localStorage.setItem(KEY, JSON.stringify({ name, email, phone })) } catch { /* ignore */ }
}
