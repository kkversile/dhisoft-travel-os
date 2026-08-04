import { ItineraryDetail } from '@/components/core-pages';
export default async function Page({ params }: { params: Promise<{ id: string }> }) { return <ItineraryDetail id={(await params).id} />; }
