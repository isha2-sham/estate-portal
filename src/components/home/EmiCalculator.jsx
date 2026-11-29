import { useState } from 'react'

export const calcEmi = (principal, annualRate, years) => {
  const r = annualRate / 12 / 100
  const n = years * 12
  if (r === 0) return principal / n
  const f = Math.pow(1 + r, n)
  return (principal * r * f) / (f - 1)
}
const inr = (n) => `₹${Math.round(n).toLocaleString('en-IN')}`
const lakh = (n) => (n >= 10000000 ? `₹${(n / 10000000).toFixed(2).replace(/\.?0+$/, '')} Cr` : `₹${(n / 100000).toFixed(0)} Lakh`)

export default function EmiCalculator() {
  const [loan, setLoan] = useState(5000000)
  const [rate, setRate] = useState(8.5)
  const [years, setYears] = useState(20)

  const emi = calcEmi(loan, rate, years)
  const total = emi * years * 12
  const interestShare = Math.round(((total - loan) / total) * 100)

  return (
    <div className="promo-card emi">
      <span className="promo-badge">Home loan</span>
      <h3>Plan your monthly EMI</h3>
      <p className="muted">Drag the sliders to see what a home loan could cost. Figures are estimates.</p>

      <div className="emi-grid">
        <div className="emi-inputs">
          <label htmlFor="emi-loan">Loan amount <strong>{lakh(loan)}</strong></label>
          <input id="emi-loan" type="range" min="1000000" max="50000000" step="500000" value={loan} onChange={(e) => setLoan(Number(e.target.value))} />
          <label htmlFor="emi-rate">Interest rate <strong>{rate.toFixed(1)}% p.a.</strong></label>
          <input id="emi-rate" type="range" min="6" max="14" step="0.1" value={rate} onChange={(e) => setRate(Number(e.target.value))} />
          <label htmlFor="emi-years">Tenure <strong>{years} years</strong></label>
          <input id="emi-years" type="range" min="5" max="30" step="1" value={years} onChange={(e) => setYears(Number(e.target.value))} />
        </div>
        <div className="emi-result" aria-live="polite">
          <span>Monthly EMI</span>
          <strong>{inr(emi)}</strong>
          <ul>
            <li><span>Principal</span><b>{inr(loan)}</b></li>
            <li><span>Total interest</span><b>{inr(total - loan)}</b></li>
            <li><span>Total payable</span><b>{inr(total)}</b></li>
          </ul>
          <div className="split-bar" aria-hidden="true"><i style={{ width: `${100 - interestShare}%` }} /></div>
          <small>{100 - interestShare}% principal · {interestShare}% interest</small>
        </div>
      </div>
    </div>
  )
}
