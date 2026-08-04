import { EnquiryEditor } from '@/components/enquiries-page';
export default async function Page({ params }: { params: Promise<{ id: string }> }) { return <EnquiryEditor id={(await params).id} />; }
