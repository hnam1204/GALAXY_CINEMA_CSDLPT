import { Link } from 'react-router-dom';
import { Button } from '@/shared/ui/Button';
import { ROUTES } from '@/shared/config/constants';

export default function NotFoundPage() {
  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center space-y-4">
      <h1 className="text-5xl font-extrabold text-[#f58020]">404</h1>
      <p className="text-base font-semibold text-[#333333]">Trang bạn tìm không tồn tại.</p>
      <Link to={ROUTES.home} className="inline-block">
        <Button>Về Trang Chủ</Button>
      </Link>
    </div>
  );
}
