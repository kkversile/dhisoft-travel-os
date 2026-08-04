import { TravellerDetail } from '@/components/travellers-page';
export default async function Page({ params }: { params: Promise<{ id: string }> }) { return <TravellerDetail id={(await params).id} />; }
