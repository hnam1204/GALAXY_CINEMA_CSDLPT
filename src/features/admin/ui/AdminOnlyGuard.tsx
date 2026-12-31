import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { Button } from '@/shared/ui/Button';

export function AdminOnlyGuard({ isAdmin, children }: { isAdmin: boolean; children: React.ReactNode }) {
  if (isAdmin) return <>{children}</>;
  return (
    <div className="mx-auto max-w-md space-y-3 rounded-lg border border-neutral-200 bg-white p-8 text-center text-[#333333]">
      <ShieldAlert className="mx-auto h-10 w-10 text-red-500" />
      <h1 className="text-lg font-extrabold">Không Có Quyền Truy Cập</h1>
      <p className="text-xs text-neutral-500">Chức năng này chỉ dành cho tài khoản quản trị viên (ADMIN).</p>
      <Link to="/admin/dashboard" className="inline-block"><Button size="sm">Về Tổng quan</Button></Link>
    </div>
  );
}
