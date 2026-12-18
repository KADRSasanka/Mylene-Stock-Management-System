// Formats a Prisma Decimal / number / string as Sri Lankan rupees.
export function formatLKR(value: { toString(): string } | number | string) {
  const n = Number(value.toString())
  return `Rs. ${n.toLocaleString("en-LK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}
