// Property data now lives in MongoDB and is served by the API (see /server).
// Only small shared constants and helpers remain here.
export const furnishingOptions = ['Unfurnished', 'Semi-Furnished', 'Fully Furnished']
export const availabilityOptions = ['Ready to Move', 'Under Construction']

export const formatPrice = (value, listingType = 'Buy') => {
  if (listingType === 'Rent') return `₹${value.toLocaleString('en-IN')}/mo`
  if (value >= 10000000) return `₹${(value / 10000000).toFixed(2).replace(/\.?0+$/, '')} Cr`
  if (value >= 100000) return `₹${(value / 100000).toFixed(2).replace(/\.?0+$/, '')} Lakh`
  return `₹${value.toLocaleString('en-IN')}`
}
