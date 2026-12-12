import { NavLink, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { clearAdminToken } from "../adminApi";

const NAV_ITEMS = [
  { to: "/admin/dashboard", label: "Dashboard" },
  { to: "/admin/users", label: "User Management" },
  { to: "/admin/bookings", label: "Order Management" },
  { to: "/admin/bikes", label: "Vehicle Management" },
  { to: "/admin/coupons", label: "Coupon Management" },
];

export default function AdminSidebar() {
  const navigate = useNavigate();

  const handleLogout = () => {
    clearAdminToken();
    toast.info("Logged out of Admin Panel.");
    navigate("/admin/login", { replace: true });
  };

  return (
    <aside className="w-[250px] max-[700px]:w-[200px] max-[500px]:w-full bg-[#171717] text-white px-5 py-[30px] max-[700px]:px-3 max-[700px]:py-5 flex flex-col shrink-0">
      <div className="text-center mb-[42px] max-[500px]:mb-5">
        <h2 className="text-[23px] m-0 font-black">WEEKEND</h2>
        <span className="text-[#ff571b] text-[23px] font-black">WHEELS</span>
        <p className="text-[#aaa] text-[10px] tracking-[4px] mt-2">ADMIN PANEL</p>
      </div>

      <nav className="flex flex-col max-[500px]:grid max-[500px]:grid-cols-2 gap-2.5">
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `block border-none px-[15px] py-3.5 text-left rounded-md text-sm font-medium no-underline transition-colors ${
                isActive
                  ? "bg-[#ff571b] text-white font-bold"
                  : "bg-transparent text-[#ccc] hover:bg-[#ff571b] hover:text-white"
              }`
            }
          >
            {item.label}
          </NavLink>
        ))}
      </nav>

      <button
        type="button"
        className="mt-auto max-[500px]:mt-5 bg-[#292929] text-white border-none p-3.5 rounded-md cursor-pointer text-sm font-semibold hover:bg-[#dc2626]"
        onClick={handleLogout}
      >
        Logout
      </button>
    </aside>
  );
}
