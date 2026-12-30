import { Link } from 'react-router-dom';

export interface SimpleDropdownItem {
  label: string;
  to: string;
}

interface HeaderSimpleDropdownProps {
  items: SimpleDropdownItem[];
  isOpen: boolean;
  onSelect: () => void;
  onMouseEnter: () => void;
  onMouseLeave: () => void;
}

export function HeaderSimpleDropdown({
  items,
  isOpen,
  onSelect,
  onMouseEnter,
  onMouseLeave,
}: HeaderSimpleDropdownProps) {
  return (
    <div
      role="menu"
      aria-hidden={!isOpen}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      className={`absolute left-1/2 top-full z-50 -translate-x-1/2 pt-3 transition-[opacity,transform] duration-200 ease-out ${
        isOpen
          ? 'pointer-events-auto visible translate-y-0 opacity-100'
          : 'pointer-events-none invisible translate-y-1 opacity-0'
      }`}
    >
      <ul className="min-w-[200px] overflow-hidden rounded-[4px] border border-black/5 bg-white py-1 shadow-[0_6px_16px_rgba(0,0,0,0.08),0_3px_6px_-4px_rgba(0,0,0,0.12),0_9px_28px_8px_rgba(0,0,0,0.05)]">
        {items.map((item) => (
          <li key={item.to} role="none">
            <Link
              role="menuitem"
              to={item.to}
              tabIndex={isOpen ? 0 : -1}
              onClick={onSelect}
              className="block whitespace-nowrap border-l-4 border-transparent px-4 py-2.5 text-center text-[14px] leading-[21px] text-[#333333] transition-colors duration-300 hover:border-[#FD841F] hover:bg-[#FB770B]/10 hover:text-[#F26B38]"
            >
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
