'use client';

import { useEffect, useState } from 'react';
import { apiGet, apiPost } from '@/lib/api';

type ListResponse<T> = { data: T[]; meta: { page: number; pageSize: number; total: number; totalPages: number } };
type Payment = { id: string; amount: string; mode: string; status: string; reference?: string };
type Booking = { id: string; number: string; outstanding: string; customer: { name: string }; payments: Payment[] };
type AuthProfile = { permissions: string[] };

function ErrorBox({ message }: { message: string }) { return <div className="error">{message}</div>; }

export function PaymentsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]); const [canVerify, setCanVerify] = useState(false); const [error, setError] = useState(''); const [busy, setBusy] = useState('');
  async function load() { try { setError(''); const [result, profile] = await Promise.all([apiGet<ListResponse<Booking>>('/bookings?page=1&pageSize=100'), apiPost<AuthProfile>('/auth/me', {})]); setBookings(result.data); setCanVerify(profile.permissions.includes('*') || profile.permissions.includes('payment.verify')); } catch (reason) { setError(reason instanceof Error ? reason.message : 'Unable to load payments'); } }
  useEffect(() => { void load(); }, []);
  async function record(booking: Booking) { setBusy(booking.id); try { await apiPost(`/bookings/${booking.id}/payments`, { amount: booking.outstanding, mode: 'BANK_TRANSFER', idempotencyKey: crypto.randomUUID(), reference: 'LOCAL-MANUAL' }); await load(); } catch (reason) { setError(reason instanceof Error ? reason.message : 'Unable to record payment'); } finally { setBusy(''); } }
  async function verify(payment: Payment) { setBusy(payment.id); try { await apiPost(`/payments/${payment.id}/verify`, {}); await load(); } catch (reason) { setError(reason instanceof Error ? reason.message : 'Unable to verify payment'); } finally { setBusy(''); } }
  return <><div className="top"><div><h1>Payments</h1><div className="muted">Manual payments are pending until an authorized finance user verifies them.</div></div></div>{error && <ErrorBox message={error} />}{bookings.map((booking) => <div className="card" key={booking.id}><div className="top"><div><h2>{booking.number} · {booking.customer.name}</h2><div className="muted">Outstanding ₹{booking.outstanding}</div></div><button className="button" disabled={busy === booking.id || booking.outstanding === '0.00'} onClick={() => void record(booking)}>{busy === booking.id ? 'Recording…' : 'Record advance'}</button></div>{booking.payments.length ? <table className="table"><thead><tr><th>Amount</th><th>Mode</th><th>Status</th><th>Reference</th><th /></tr></thead><tbody>{booking.payments.map((payment) => <tr key={payment.id}><td>₹{payment.amount}</td><td>{payment.mode}</td><td><span className="badge">{payment.status}</span></td><td>{payment.reference ?? '—'}</td><td>{canVerify && payment.status === 'PENDING' && <button className="button secondary" disabled={busy === payment.id} onClick={() => void verify(payment)}>{busy === payment.id ? 'Verifying…' : 'Verify'}</button>}</td></tr>)}</tbody></table> : <div className="empty">No payments recorded.</div>}</div>)}{!bookings.length && !error && <div className="card empty">No bookings available for payment allocation.</div>}</>;
}
