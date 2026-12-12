import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import AdminSidebar from "../components/AdminSidebar";
import AdminNavbar from "../components/AdminNavbar";
import { adminFetch } from "../adminApi";
import { useModal } from "../../context/modalContext";

const ORDER_STATUSES = ["Pending", "Confirmed", "Completed", "Cancelled"];

const STATUS_BADGE = {
  Pending: "bg-[#fff5f0] text-[#d94b18]",
  Confirmed: "bg-[#eef4ff] text-[#1d4ed8]",
  Completed: "bg-[#e9f8ef] text-[#18864b]",
  Cancelled: "bg-[#fdecec] text-[#b42318]",
};

export default function Bookings() {
  const navigate = useNavigate();
  const { showModal } = useModal();

  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [busyId, setBusyId] = useState("");

  useEffect(() => {
    let ignore = false;
    const fetchBookings = async () => {
      try {
        const data = await adminFetch("/bookings", {}, navigate);
        if (!ignore) {
          setBookings(data.bookings || []);
        }
      } catch (error) {
        if (!ignore) {
          toast.error(error.message || "Failed to load orders.");
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    fetchBookings();
    return () => {
      ignore = true;
    };
  }, [navigate]);

  const handleStatusChange = async (bookingId, nextStatus) => {
    try {
      setBusyId(bookingId);
      const data = await adminFetch(
        `/bookings/${bookingId}/status`,
        {
          method: "PATCH",
          body: JSON.stringify({ status: nextStatus }),
        },
        navigate
      );
      setBookings((prev) =>
        prev.map((item) => (item._id === bookingId ? data.booking : item))
      );
      toast.success(`Order status updated to ${nextStatus}.`);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setBusyId("");
    }
  };

  const handleDeleteOrder = (booking) => {
    showModal({
      title: "Delete Order",
      message: `Delete booking for ${booking.bike?.name || "Bike"} by ${
        booking.user?.fullName || "User"
      }?`,
      type: "warning",
      showCancel: true,
      confirmText: "Delete Order",
      cancelText: "Cancel",
      onConfirm: async () => {
        try {
          setBusyId(booking._id);
          await adminFetch(
            `/bookings/${booking._id}`,
            { method: "DELETE" },
            navigate
          );
          setBookings((prev) => prev.filter((item) => item._id !== booking._id));
          toast.success("Order deleted successfully.");
        } catch (error) {
          toast.error(error.message);
        } finally {
          setBusyId("");
        }
      },
    });
  };

  const filteredBookings = bookings.filter((booking) => {
    const matchesStatus =
      statusFilter === "All" || booking.status === statusFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      booking.user?.fullName?.toLowerCase().includes(q) ||
      booking.user?.email?.toLowerCase().includes(q) ||
      booking.guestCustomer?.fullName?.toLowerCase().includes(q) ||
      booking.guestCustomer?.phone?.toLowerCase().includes(q) ||
      booking.guestCustomer?.email?.toLowerCase().includes(q) ||
      booking.bike?.name?.toLowerCase().includes(q) ||
      booking.pickupLocation?.toLowerCase().includes(q) ||
      booking.razorpayPaymentId?.toLowerCase().includes(q) ||
      booking.razorpayOrderId?.toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  const confirmedRevenue = bookings
    .filter((b) => b.status === "Confirmed" || b.status === "Completed")
    .reduce((sum, b) => sum + (b.totalAmount || 0), 0);

  return (
    <div className="flex max-[500px]:flex-col min-h-screen bg-[#f5f6fa] font-sans">
      <AdminSidebar />

      <main className="flex-1 p-[35px] max-[700px]:p-5 min-w-0">
        <AdminNavbar
          title="Order Management"
          subtitle="Track customer bookings, Razorpay payment receipts, and update rental statuses."
        />

        {/* Summary Cards */}
        <section className="grid grid-cols-4 max-[1000px]:grid-cols-2 max-[500px]:grid-cols-1 gap-4 mb-6">
          <div className="bg-white p-5 rounded-[10px] shadow-[0_3px_15px_rgba(0,0,0,0.04)]">
            <p className="text-xs font-semibold text-[#777] m-0">Total Orders</p>
            <h2 className="text-2xl font-bold text-[#222] mt-2 mb-0">{bookings.length}</h2>
          </div>
          <div className="bg-white p-5 rounded-[10px] shadow-[0_3px_15px_rgba(0,0,0,0.04)]">
            <p className="text-xs font-semibold text-[#777] m-0">Confirmed</p>
            <h2 className="text-2xl font-bold text-[#1d4ed8] mt-2 mb-0">
              {bookings.filter((b) => b.status === "Confirmed").length}
            </h2>
          </div>
          <div className="bg-white p-5 rounded-[10px] shadow-[0_3px_15px_rgba(0,0,0,0.04)]">
            <p className="text-xs font-semibold text-[#777] m-0">Completed</p>
            <h2 className="text-2xl font-bold text-[#18864b] mt-2 mb-0">
              {bookings.filter((b) => b.status === "Completed").length}
            </h2>
          </div>
          <div className="bg-white p-5 rounded-[10px] shadow-[0_3px_15px_rgba(0,0,0,0.04)]">
            <p className="text-xs font-semibold text-[#777] m-0">Order Revenue</p>
            <h2 className="text-2xl font-bold text-[#ff571b] mt-2 mb-0">
              ₹{confirmedRevenue.toLocaleString("en-IN")}
            </h2>
          </div>
        </section>

        {/* Search & Filters */}
        <section className="bg-white p-5 rounded-[10px] shadow-[0_3px_15px_rgba(0,0,0,0.04)] mb-6 flex max-[700px]:flex-col gap-3 items-center justify-between">
          <input
            type="text"
            placeholder="Search by rider, bike, pickup hub, or Razorpay ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full max-w-[420px] h-10 px-3.5 border border-[#ddd] rounded-md text-xs outline-none focus:border-[#ff571b]"
          />

          <div className="flex items-center gap-2 flex-wrap">
            {["All", ...ORDER_STATUSES].map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`px-3 py-2 rounded-md text-xs font-bold border cursor-pointer ${
                  statusFilter === status
                    ? "bg-[#ff571b] text-white border-[#ff571b]"
                    : "bg-white text-[#555] border-[#ddd] hover:border-[#ff571b]"
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        </section>

        {/* Orders Table */}
        <section className="bg-white p-5 rounded-[10px] shadow-[0_3px_15px_rgba(0,0,0,0.04)] overflow-x-auto">
          {loading ? (
            <p className="text-sm text-[#777] text-center py-10">Loading orders...</p>
          ) : filteredBookings.length === 0 ? (
            <p className="text-sm text-[#777] text-center py-10">
              No orders found.
            </p>
          ) : (
            <table className="w-full border-collapse text-left min-w-[880px]">
              <thead>
                <tr className="border-b border-[#eee] text-[11px] font-extrabold text-[#777] uppercase">
                  <th className="py-3 px-3">Vehicle & Hub</th>
                  <th className="py-3 px-3">Customer</th>
                  <th className="py-3 px-3">Rental Dates</th>
                  <th className="py-3 px-3">Amount & Payment</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f1f3f5] text-xs">
                {filteredBookings.map((booking) => (
                  <tr key={booking._id} className="hover:bg-[#fafafa]">
                    <td className="py-3.5 px-3">
                      <div className="font-bold text-[#222] text-sm">
                        {booking.bike?.name || "Bike"}
                      </div>
                      <div className="text-[#777] text-[11px]">
                        {booking.bike?.category} · Pickup: {booking.pickupLocation || "Ernakulam"}
                      </div>
                    </td>
                    <td className="py-3.5 px-3">
                      <div className="font-semibold text-[#222]">
                        {booking.user?.fullName ||
                          booking.guestCustomer?.fullName ||
                          "Unknown User"}
                        <span
                          className={`ml-2 px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase ${
                            booking.bookingType === "manual"
                              ? "bg-[#f3e8ff] text-[#6d28d9]"
                              : "bg-[#f3f4f6] text-[#4b5563]"
                          }`}
                        >
                          {booking.bookingType === "manual" ? "Manual" : "Online"}
                        </span>
                      </div>
                      <div className="text-[#777] text-[11px]">
                        {booking.user?.email ||
                          booking.guestCustomer?.email ||
                          booking.guestCustomer?.phone ||
                          "—"}
                      </div>
                    </td>
                    <td className="py-3.5 px-3">
                      <div className="font-semibold text-[#333]">
                        {String(booking.startDate).slice(0, 10)} →{" "}
                        {String(booking.endDate).slice(0, 10)}
                      </div>
                      <div className="text-[#888] text-[11px]">
                        {booking.totalDays} day(s)
                      </div>
                    </td>
                    <td className="py-3.5 px-3">
                      <div className="font-black text-[#222]">
                        ₹{(booking.totalAmount || 0).toLocaleString("en-IN")}
                      </div>
                      <div className="text-[11px] text-[#777]">
                        {booking.paymentStatus || "Pending"}
                        {booking.payment?.couponCode
                          ? ` · Coupon: ${booking.payment.couponCode}`
                          : ""}
                      </div>
                      {booking.razorpayPaymentId && (
                        <div className="text-[10px] text-[#888] break-all">
                          {booking.razorpayPaymentId}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-3">
                      <select
                        value={booking.status}
                        disabled={busyId === booking._id}
                        onChange={(e) =>
                          handleStatusChange(booking._id, e.target.value)
                        }
                        className={`px-2.5 py-1.5 rounded text-[11px] font-bold border border-[#e5e7eb] outline-none cursor-pointer ${
                          STATUS_BADGE[booking.status] || "bg-[#f3f4f6] text-[#333]"
                        }`}
                      >
                        {ORDER_STATUSES.map((status) => (
                          <option key={status} value={status} className="bg-white text-[#222]">
                            {status}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3.5 px-3 text-right">
                      <button
                        type="button"
                        disabled={busyId === booking._id}
                        onClick={() => handleDeleteOrder(booking)}
                        className="px-2.5 py-1.5 rounded border border-[#f5b8b8] bg-[#fdecec] text-[11px] font-bold text-[#b42318] cursor-pointer hover:bg-[#dc2626] hover:text-white disabled:opacity-50"
                      >
                        Delete
                      </button>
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
