import { isRouteErrorResponse, Link, useRouteError } from 'react-router-dom';
import { AlertTriangle, Home, RefreshCw } from 'lucide-react';
import { Button } from './Button';
import { ROUTES } from '@/shared/config/constants';

export function RouteErrorFallback() {
  const error = useRouteError();
  let detail = '';
  if (isRouteErrorResponse(error)) {
    detail = `${error.status} ${error.statusText}`;
  } else if (error instanceof Error) {
    detail = error.message;
  }

  const isLocalDev =
    typeof window !== 'undefined' &&
    (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

  return (
    <div className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center px-4 py-16 text-center space-y-4">
      <AlertTriangle className="h-12 w-12 text-[#f58020]" />
      <h1 className="text-xl font-extrabold text-[#333333]">Đã xảy ra lỗi khi tải trang</h1>
      <p className="text-sm text-neutral-500">
        Rất tiếc, trang bạn truy cập vừa gặp sự cố ngoài ý muốn. Vui lòng thử tải lại hoặc quay về
        trang chủ.
      </p>
      {isLocalDev && detail && (
        <pre className="w-full overflow-x-auto rounded border border-red-200 bg-red-50 p-3 text-left text-xs text-red-700">
          {detail}
        </pre>
      )}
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
