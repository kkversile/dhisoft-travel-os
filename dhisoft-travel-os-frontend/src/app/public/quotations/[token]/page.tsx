'use client';
import { useEffect, useState } from 'react';
import { apiGet, apiPost } from '@/lib/api';

type PublicQuotation = { id: string; number: string; status: string; total: string; validUntil: string; itinerary: { title: string; customer: { name: string }; days: { dayNumber: number; title: string; startCity: string; endCity: string }[]; services: { description: string; sellingPrice: string }[] } };
export default function Page({ params }: { params: Promise<{ token: string }> }) {
  const [token, setToken] = useState(''); const [quotation, setQuotation] = useState<PublicQuotation>(); const [accepted, setAccepted] = useState<{ number: string }>(); const [error, setError] = useState('');
  useEffect(() => { params.then(({ token: value }) => { setToken(value); return apiGet<PublicQuotation>(`/public/quotations/${value}`); }).then(setQuotation).catch((reason: Error) => setError(reason.message)); }, [params]);
  async function accept() { try { const result = await apiPost<{ number: string }>(`/public/quotations/${token}/accept`, { idempotencyKey: crypto.randomUUID() }); setAccepted(result); } catch (reason) { setError(reason instanceof Error ? reason.message : 'Unable to accept quotation'); } }
  if (error) return <div className="login-shell"><div className="login-card"><div className="error">{error}</div></div></div>; if (!quotation) return <div className="login-shell"><div className="login-card">Loading quotation…</div></div>;
  return <div className="login-shell"><main className="login-card"><h1>{quotation.itinerary.title}</h1><p className="muted">Quotation {quotation.number} · Prepared for {quotation.itinerary.customer.name}</p><div className="card"><div className="muted">Total</div><div className="metric">₹{quotation.total}</div><p>Valid until {new Date(quotation.validUntil).toLocaleDateString()}</p></div><h2>Journey overview</h2>{quotation.itinerary.days.map((day) => <div className="card" key={day.dayNumber}><strong>Day {day.dayNumber}: {day.title}</strong><div className="muted">{day.startCity} → {day.endCity}</div></div>)}{accepted ? <div className="hero"><h2>Thank you. Your booking is {accepted.number}.</h2><p>Our operations team can now begin confirmation work.</p></div> : <button className="button" onClick={accept}>Accept quotation</button>}</main></div>;
}
