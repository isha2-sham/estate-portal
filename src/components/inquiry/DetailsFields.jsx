const FIELDS = {
  name: { label: 'Full name', type: 'text', auto: 'name', placeholder: 'e.g. Isha Sharma' },
  email: { label: 'Email', type: 'email', auto: 'email', placeholder: 'you@example.com' },
  phone: { label: 'Mobile number', type: 'tel', auto: 'tel', placeholder: '98765 43210' },
}

export default function DetailsFields({ values, errors, onChange, prefix, fields = ['name', 'email', 'phone'] }) {
  return (
    <div className="details-fields">
      {fields.map((key) => {
        const f = FIELDS[key]
        const id = `${prefix}-${key}`
        return (
          <div className="field" key={key}>
            <label htmlFor={id}>{f.label}</label>
            <input
              id={id}
              type={f.type}
              value={values[key]}
              autoComplete={f.auto}
              placeholder={f.placeholder}
              onChange={(e) => onChange(key, e.target.value)}
              aria-invalid={errors[key] ? 'true' : undefined}
              aria-describedby={errors[key] ? `${id}-err` : undefined}
            />
            {errors[key] && <p className="field-error" id={`${id}-err`} role="alert">{errors[key]}</p>}
          </div>
        )
      })}
    </div>
  )
}
