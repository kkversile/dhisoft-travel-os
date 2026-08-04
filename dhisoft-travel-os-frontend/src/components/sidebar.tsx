import Link from 'next/link';

const items = [
  ['Dashboard', '/dashboard'], ['Enquiries', '/enquiries'], ['Customers', '/customers'], ['Travellers', '/travellers'],
  ['Itineraries', '/itineraries'], ['Quotations', '/quotations'], ['Bookings', '/bookings'], ['Payments', '/payments'], ['Tasks', '/tasks'],
  ['Hotels', '/modules/hotels'], ['Vehicles', '/modules/vehicles'], ['Activities', '/modules/activities'], ['Guides', '/modules/guides'],
  ['Destinations', '/modules/destinations'], ['Suppliers', '/modules/suppliers'], ['Reports', '/modules/reports'], ['Users', '/modules/users'], ['Roles', '/modules/roles'], ['Audit', '/modules/audit'],
];

export function Sidebar() {
  return <aside className="sidebar"><Link className="brand" href="/dashboard">DHISOFT<span>Travel OS</span></Link><nav className="nav">{items.map(([label, href]) => <Link key={href} href={href}>{label}</Link>)}</nav><Link className="sidebar-login" href="/login">Sign in / switch account</Link></aside>;
}
