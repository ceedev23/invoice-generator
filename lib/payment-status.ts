// Use the editor's calculated amounts so hidden payment fields stay excluded.
export function paymentStatus(total: number, balance: number, due: string, now = new Date()) {
  const cents = Math.round(balance * 100);
  if (!Number.isFinite(total) || !Number.isFinite(balance) || Math.round(total * 100) <= 0) return '';
  if (cents < 0) return 'Overpaid';
  if (cents === 0) return 'Paid';
  const partial = cents < Math.round(total * 100);
  const deadline = new Date(due + 'T00:00:00Z');
  const valid = Number.isFinite(deadline.getTime()) && deadline.toISOString().slice(0, 10) === due;
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  if (valid && deadline.getTime() < today) return partial ? 'Overdue · Partially paid' : 'Overdue';
  return partial ? 'Partially paid' : 'Unpaid';
}
