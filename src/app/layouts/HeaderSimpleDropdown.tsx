import { Link } from 'react-router-dom';

export interface SimpleDropdownItem {
  label: string;
  to: string;
}

interface HeaderSimpleDropdownProps {
  items: SimpleDropdownItem[];
}

export function HeaderSimpleDropdown({ items }: HeaderSimpleDropdownProps) {
  const closeOnSelect = () => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  };

  return (
    <div
      role="menu"
      onKeyDown={(event) => {
        if (event.key === 'Escape') closeOnSelect();
      }}
      className="pointer-events-none invisible absolute left-1/2 top-full z-50 -translate-x-1/2 translate-y-2 pt-3 opacity-0 transition-all duration-200 ease-out group-hover:pointer-events-auto group-hover:visible group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100"
    >
      <ul className="min-w-[200px] overflow-hidden rounded-[4px] border border-black/5 bg-white py-1 shadow-[0_6px_16px_rgba(0,0,0,0.08),0_3px_6px_-4px_rgba(0,0,0,0.12),0_9px_28px_8px_rgba(0,0,0,0.05)]">
        {items.map((item) => (
          <li key={item.to} role="none">
            <Link
              role="menuitem"
              to={item.to}
              onClick={closeOnSelect}
              className="block whitespace-nowrap border-l-4 border-transparent px-4 py-2.5 text-center text-[14px] leading-[21px] text-[#333333] transition-all duration-300 hover:border-[#FD841F] hover:bg-[#FB770B]/10 hover:text-[#F26B38]"
            >
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
