import { Sidebar } from '@/components/Sidebar';
import { UploadReceipt } from '@/components/UploadReceipt';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', display: 'flex', flexWrap: 'wrap' }}>
      <Sidebar />
      <main style={{ flex: '999 1 620px', minWidth: 0, padding: '26px 34px' }}>{children}</main>
      <UploadReceipt />
    </div>
  );
}
