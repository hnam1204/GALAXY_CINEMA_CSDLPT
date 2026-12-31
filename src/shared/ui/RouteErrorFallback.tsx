import { Link } from 'react-router-dom';
import { AlertTriangle, Home, RefreshCw } from 'lucide-react';
import { Button } from './Button';
import { ROUTES } from '@/shared/config/constants';

export function RouteErrorFallback() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center px-4 py-16 text-center space-y-4">
      <AlertTriangle className="h-12 w-12 text-[#f58020]" />
      <h1 className="text-xl font-extrabold text-[#333333]">Đã xảy ra lỗi khi tải trang</h1>
      <p className="text-sm text-neutral-500">
        Rất tiếc, trang bạn truy cập vừa gặp sự cố ngoài ý muốn. Vui lòng thử tải lại hoặc quay về
        trang chủ.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
        <Button type="button" onClick={() => window.location.reload()}>
          <RefreshCw className="h-4 w-4" />
          Tải lại trang
        </Button>
        <Link to={ROUTES.home}>
          <Button variant="outline">
            <Home className="h-4 w-4" />
            Về trang chủ
          </Button>
        </Link>
      </div>
    </div>
  );
}
