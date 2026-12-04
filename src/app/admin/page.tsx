import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { isAdminAuthenticated, verifyAdminAccessKey } from '@/lib/auth';
import AdminLogin from '@/components/admin/AdminLogin';
import AdminDashboard from '@/components/admin/AdminDashboard';

export const metadata: Metadata = {
  title: 'Admin Dashboard - SmartCard',
  description: 'Manage smart NFC and QR review cards, track analytics, and generate bulk cards.',
  robots: {
    index: false,
    follow: false,
  },
};

// Force dynamic rendering since we are checking authentication cookies
export const dynamic = 'force-dynamic';

interface AdminPageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export default async function AdminPage({ searchParams }: AdminPageProps) {
  const authenticated = await isAdminAuthenticated();

  if (authenticated) {
    return <AdminDashboard />;
  }

  const resolvedSearchParams = await searchParams;
  const rawKey = resolvedSearchParams.key;
  const accessKey = typeof rawKey === 'string' ? rawKey : undefined;

  if (!verifyAdminAccessKey(accessKey)) {
    notFound();
  }

  return <AdminLogin accessKey={accessKey} />;
}
