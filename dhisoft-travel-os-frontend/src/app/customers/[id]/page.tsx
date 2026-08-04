import { CustomerDetail } from '@/components/core-pages';
export default async function Page({ params }: { params: Promise<{ id: string }> }) { return <CustomerDetail id={(await params).id} />; }
