import { Link } from 'react-router-dom';
import { SectionHeading } from '@/shared/ui/SectionHeading';
import { ROUTES } from '@/shared/config/constants';

export function SeoAboutSection() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-10 text-sm leading-relaxed text-[#4a4a4a]">
      <SectionHeading title="TRANG CHỦ" className="mb-4" />
      <div className="space-y-3">
        <p>
          <Link to={ROUTES.home} className="font-semibold text-[#034ea2] hover:underline">
            Galaxy Cinema
          </Link>{' '}
          là một trong những hệ thống rạp chiếu phim hiện đại hàng đầu Việt Nam, mang đến trải
          nghiệm điện ảnh chuẩn quốc tế với công nghệ{' '}
          <strong className="text-[#333333]">IMAX Laser</strong>,{' '}
          <strong className="text-[#333333]">Dolby Vision + Atmos</strong> cùng các phòng chiếu đặc
          biệt như Lagom, Romántico, Laurus và Cine de Kids.
        </p>
        <p>
          Bên cạnh lịch chiếu phim bom tấn Hollywood, phim Việt và phim châu Á cập nhật liên tục,
          khán giả có thể dễ dàng theo dõi{' '}
          <Link to={ROUTES.reviews} className="text-[#034ea2] hover:underline">
            bình luận phim
          </Link>
          , săn{' '}
          <Link to={ROUTES.promotions} className="text-[#034ea2] hover:underline">
            ưu đãi thành viên G-Star &amp; U22
          </Link>{' '}
          và đặt vé trực tuyến nhanh chóng trên mọi thiết bị.
        </p>
      </div>
    </section>
  );
}
