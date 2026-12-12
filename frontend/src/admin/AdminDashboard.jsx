import { Link, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import AdminSidebar from "./components/AdminSidebar";
import AdminNavbar from "./components/AdminNavbar";
import { adminFetch, API_BASE_URL, getAdminToken, parseJsonResponse } from "./adminApi";

export default function AdminDashboard() {
  const navigate = useNavigate();

  const [totalBikes, setTotalBikes] = useState(0);
  const [loading, setLoading] = useState(true);

  const [totalBookings, setTotalBookings] = useState(0);
  const [bookingLoading, setBookingLoading] = useState(true);

  const [totalUsers, setTotalUsers] = useState(0);
  const [usersLoading, setUsersLoading] = useState(true);

  const [totalRevenue, setTotalRevenue] = useState(0);
  const [revenueLoading, setRevenueLoading] = useState(true);

  const [recentBookings, setRecentBookings] = useState([]);

  useEffect(() => {
    if (!getAdminToken()) {
      navigate("/admin/login", { replace: true });
    }
  }, [navigate]);

  useEffect(() => {
    const fetchTotalBikes = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/bikes`);
        const data = await parseJsonResponse(response);
        if (!response.ok) {
          throw new Error(data.message || "Failed to fetch bikes");
        }
        setTotalBikes(data.count || 0);
      } catch (error) {
        console.error("Dashboard bike count error:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchTotalBikes();
  }, []);

  useEffect(() => {
    const fetchBookingsData = async () => {
      try {
        const [countData, listData] = await Promise.all([
          adminFetch("/bookings/count", {}, navigate),
          adminFetch("/bookings", {}, navigate),
        ]);
        setTotalBookings(countData.totalBookings || 0);
        setRecentBookings((listData.bookings || []).slice(0, 5));
      } catch (error) {
        console.error("Dashboard booking error:", error);
      } finally {
        setBookingLoading(false);
      }
    };

    fetchBookingsData();
  }, [navigate]);

  useEffect(() => {
    const fetchTotalUsers = async () => {
      try {
        const data = await adminFetch("/auth/admin/users/count", {}, navigate);
        setTotalUsers(data.totalUsers || 0);
      } catch (error) {
        console.error("Dashboard users count error:", error);
      } finally {
        setUsersLoading(false);
      }
    };

    fetchTotalUsers();
  }, [navigate]);

  useEffect(() => {
    const fetchTotalRevenue = async () => {
      try {
        const data = await adminFetch("/bookings/revenue", {}, navigate);
        setTotalRevenue(data.totalRevenue || 0);
      } catch (error) {
        console.error("Dashboard revenue error:", error);
      } finally {
        setRevenueLoading(false);
      }
    };

    fetchTotalRevenue();
  }, [navigate]);

  const statCardClass =
    "bg-white p-[25px] rounded-[10px] shadow-[0_3px_15px_rgba(0,0,0,0.04)]";

  return (
    <div className="flex max-[500px]:flex-col min-h-screen bg-[#f5f6fa] font-sans">
      <AdminSidebar />

      <main className="flex-1 p-[35px] max-[700px]:p-5 min-w-0">
        <AdminNavbar
          title="Dashboard"
          subtitle="Overview of users, orders, fleet vehicles, and revenue."
        />

        <section className="bg-[#ff571b] text-white p-[30px] rounded-[10px] mb-[30px] flex max-[700px]:flex-col justify-between items-center max-[700px]:items-start gap-4">
          <div>
            <h2 className="text-[23px] font-bold mt-0 mb-2">
              Welcome to Weekend Wheels
            </h2>
            <p className="text-sm m-0 opacity-90">
              Manage your users, orders, vehicles, and discount coupons from one place.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              to="/admin/users"
              className="px-3.5 py-2 rounded bg-white/15 text-white text-xs font-bold no-underline hover:bg-white hover:text-[#ff571b]"
            >
              Users
            </Link>
            <Link
              to="/admin/bookings"
              className="px-3.5 py-2 rounded bg-white/15 text-white text-xs font-bold no-underline hover:bg-white hover:text-[#ff571b]"
            >
              Orders
            </Link>
            <Link
              to="/admin/bikes"
              className="px-3.5 py-2 rounded bg-white/15 text-white text-xs font-bold no-underline hover:bg-white hover:text-[#ff571b]"
            >
              Vehicles
            </Link>
            <Link
              to="/admin/coupons"
              className="px-3.5 py-2 rounded bg-white/15 text-white text-xs font-bold no-underline hover:bg-white hover:text-[#ff571b]"
            >
              Coupons
            </Link>
          </div>
        </section>

        {/* STAT CARDS */}
        <section className="grid grid-cols-4 max-[1100px]:grid-cols-2 max-[500px]:grid-cols-1 gap-5 mb-[35px]">
          <Link to="/admin/bikes" className={`${statCardClass} no-underline`}>
            <h3 className="text-[#777] text-[13px] font-semibold">Total Vehicles</h3>
            <h1 className="text-[#222] text-[29px] font-bold mt-[15px] mb-0">
              {loading ? "Loading..." : totalBikes}
            </h1>
          </Link>

          <Link to="/admin/bookings" className={`${statCardClass} no-underline`}>
            <h3 className="text-[#777] text-[13px] font-semibold">Total Orders</h3>
            <h1 className="text-[#222] text-[29px] font-bold mt-[15px] mb-0">
              {bookingLoading ? "Loading..." : totalBookings}
            </h1>
          </Link>

          <Link to="/admin/users" className={`${statCardClass} no-underline`}>
            <h3 className="text-[#777] text-[13px] font-semibold">Total Riders</h3>
            <h1 className="text-[#222] text-[29px] font-bold mt-[15px] mb-0">
              {usersLoading ? "Loading..." : totalUsers}
            </h1>
          </Link>

          <Link to="/admin/bookings" className={`${statCardClass} no-underline`}>
            <h3 className="text-[#777] text-[13px] font-semibold">Total Revenue</h3>
            <h1 className="text-[#ff571b] text-[29px] font-bold mt-[15px] mb-0">
              {revenueLoading
                ? "Loading..."
                : `₹${totalRevenue.toLocaleString("en-IN")}`}
            </h1>
          </Link>
        </section>

        {/* RECENT BOOKINGS */}
        <section className="bg-white p-[25px] rounded-[10px] shadow-[0_3px_15px_rgba(0,0,0,0.04)] overflow-x-auto">
          <div className="flex justify-between items-center mb-5">
            <h2 className="text-[19px] font-bold text-[#222] m-0">
              Recent Orders
            </h2>
            <Link
              to="/admin/bookings"
              className="text-xs font-bold text-[#ff571b] no-underline hover:underline"
            >
              Manage All Orders →
            </Link>
          </div>

          {bookingLoading ? (
            <div className="p-[35px] text-center text-[#999] bg-[#fafafa] rounded-lg">
              <p>Loading recent orders...</p>
            </div>
          ) : recentBookings.length === 0 ? (
            <div className="p-[35px] text-center text-[#999] bg-[#fafafa] rounded-lg">
              <p>No bookings available yet.</p>
            </div>
          ) : (
            <table className="w-full border-collapse text-left min-w-[640px]">
              <thead>
                <tr className="border-b border-[#eee] text-[11px] font-extrabold text-[#777] uppercase">
                  <th className="py-2.5 px-3">Vehicle</th>
                  <th className="py-2.5 px-3">Customer</th>
                  <th className="py-2.5 px-3">Dates</th>
                  <th className="py-2.5 px-3">Amount</th>
                  <th className="py-2.5 px-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f1f3f5] text-xs">
                {recentBookings.map((booking) => (
                  <tr key={booking._id}>
                    <td className="py-3 px-3 font-bold text-[#222]">
                      {booking.bike?.name || "Bike"}
                    </td>
                    <td className="py-3 px-3 text-[#555]">
                      {booking.user?.fullName || booking.user?.email || "Rider"}
                    </td>
                    <td className="py-3 px-3 text-[#666]">
                      {String(booking.startDate).slice(0, 10)} →{" "}
                      {String(booking.endDate).slice(0, 10)}
                    </td>
                    <td className="py-3 px-3 font-bold text-[#222]">
                      ₹{(booking.totalAmount || 0).toLocaleString("en-IN")}
                    </td>
                    <td className="py-3 px-3">
                      <span className="px-2 py-1 rounded bg-[#eef4ff] text-[#1d4ed8] text-[10px] font-bold">
                        {booking.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </main>
    </div>
  );
}
