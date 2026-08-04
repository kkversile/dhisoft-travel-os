import { TravellerEditor } from '@/components/travellers-page';
export default async function Page({ params }: { params: Promise<{ id: string }> }) { return <TravellerEditor id={(await params).id} />; }
