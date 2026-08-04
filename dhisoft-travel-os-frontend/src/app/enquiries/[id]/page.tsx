import { EnquiryDetail } from '@/components/enquiries-page';
export default async function Page({ params }: { params: Promise<{ id: string }> }) { return <EnquiryDetail id={(await params).id} />; }
