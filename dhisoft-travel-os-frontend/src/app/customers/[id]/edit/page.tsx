import { CustomerEditor } from '@/components/core-pages';
export default async function Page({ params }: { params: Promise<{ id: string }> }) { return <CustomerEditor id={(await params).id} />; }
