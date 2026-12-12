import { Link } from "react-router-dom";

export default function AdminNavbar({ title, subtitle }) {
  return (
    <header className="flex max-[700px]:flex-col justify-between items-center max-[700px]:items-start gap-3 mb-[28px]">
      <div>
        <h1 className="text-[27px] font-bold text-[#222] m-0">{title}</h1>
        {subtitle && (
          <p className="text-xs text-[#777] mt-1 mb-0">{subtitle}</p>
        )}
      </div>

      <div className="flex items-center gap-3">
        <span className="text-xs font-semibold text-[#555] bg-white px-3.5 py-2 rounded-md border border-[#e5e7eb]">
          Welcome, Admin
        </span>
        <Link
          to="/home"
          className="text-xs font-bold text-[#ff571b] bg-[#fff0e9] px-3.5 py-2 rounded-md no-underline hover:bg-[#ff571b] hover:text-white transition-colors"
        >
          Storefront ↗
        </Link>
      </div>
    </header>
  );
}
