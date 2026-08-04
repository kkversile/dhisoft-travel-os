import Link from 'next/link';

const deferred = new Set(['hotels', 'vehicles', 'activities', 'guides', 'destinations', 'suppliers', 'reports', 'users', 'roles']);
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const slug = (await params).slug;
  const title = slug.split('-').map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(' ');
  return <><div className="top"><div><h1>{title}</h1><div className="muted">This module is intentionally marked as a foundation item until its real API and workflow are implemented.</div></div><Link className="button secondary" href="/dashboard">Back to dashboard</Link></div><div className="card"><h2>{deferred.has(slug) ? 'Foundation pending' : 'Module unavailable'}</h2><p className="muted">There are no fake records or non-functional actions on this screen. The secure core workflow is available from the main navigation.</p></div></>;
}
