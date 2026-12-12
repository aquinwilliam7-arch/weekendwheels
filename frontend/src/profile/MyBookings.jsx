import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import Navbar from "../home/navbar";
import Footer from "../home/footer";
import { downloadBookingInvoice } from "../utils/invoiceGenerator";

const API_BASE_URL = "http://localhost:5000/api";

export default function MyBookings() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchBookings = async () => {
      const token = localStorage.getItem("token");

      if (!token) {
        setError("Please log in to view your bookings.");
        setLoading(false);
        return;
      }

      try {
        const response = await fetch(`${API_BASE_URL}/bookings/my`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Failed to load bookings.");
        }

        setBookings(data.bookings || []);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchBookings();
  }, []);

  const primaryBtnClass =
    "px-[18px] py-3 bg-[#ff571b] text-white border-none rounded text-[11px] font-black cursor-pointer no-underline";

  return (
    <>
      <Navbar />
      <section className="min-h-screen px-[3%] py-6 bg-[#f4f6f8] text-[#252525] font-inter box-border">
        <div className="text-[10px] text-[#888] font-semibold mb-4">
          <Link to="/home" className="text-[#777] no-underline hover:text-[#ff571b]">HOME</Link> /{" "}
          <Link to="/profile" className="text-[#777] no-underline hover:text-[#ff571b]">PROFILE</Link> /{" "}
          <strong className="text-[#222]">MY BOOKINGS</strong>
        </div>

        <div className="flex justify-between items-center gap-4 mb-6">
          <div>
            <p className="text-[#ff571b] text-[10px] font-black tracking-[1px] mt-0 mb-1.5">
              RENTAL HISTORY & PAYMENT RECEIPTS
            </p>
            <h1 className="text-2xl font-black mt-0 mb-1.5">MY BOOKINGS</h1>
            <span className="text-xs text-[#666]">
              View your confirmed rides and Razorpay transaction IDs.
            </span>
          </div>
          <Link to="/bikes" className={primaryBtnClass}>
            BOOK ANOTHER RIDE →
          </Link>
        </div>

        {loading ? (
          <div className="bg-white border border-[#e9e9e9] rounded-md p-[18px] shadow-[0_3px_12px_rgba(0,0,0,0.025)]">
            <p className="text-[#777] text-xs m-0">Loading your bookings...</p>
          </div>
        ) : error ? (
          <div className="bg-white border border-[#e9e9e9] rounded-md p-[18px] shadow-[0_3px_12px_rgba(0,0,0,0.025)]">
            <div className="bg-[#fdecec] border border-[#f5b8b8] text-[#b42318] text-[11px] font-semibold p-2.5 rounded mb-3">
              {error}
            </div>
            <Link to="/login" className={`${primaryBtnClass} inline-block`}>
              GO TO LOGIN →
            </Link>
          </div>
        ) : bookings.length === 0 ? (
          <div className="bg-white border border-[#e8e8e8] rounded-md px-7 py-10 max-w-[780px] my-5 mx-auto text-center">
            <h2 className="text-lg font-bold mb-2">No bookings yet</h2>
            <p className="text-xs text-[#666] mb-4">
              Once you complete a Razorpay checkout, your rides will appear here.
            </p>
            <Link to="/bikes" className={`${primaryBtnClass} inline-block`}>
              EXPLORE BIKES →
            </Link>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {bookings.map((booking) => (
              <div
                className="bg-white border border-[#e9e9e9] rounded-md p-[18px] shadow-[0_3px_12px_rgba(0,0,0,0.025)]"
                key={booking._id}
              >
                <div className="flex justify-between items-center border-none p-0 m-0">
                  <div>
                    <strong className="block text-[13px] mb-1">
                      {booking.bike?.name || "Weekend Wheels Bike"}
                    </strong>
                    <span className="text-[11px] text-[#666]">
                      {booking.bike?.category} · Pickup: {booking.pickupLocation || "Ernakulam"} ·{" "}
                      {String(booking.startDate).slice(0, 10)} to{" "}
                      {String(booking.endDate).slice(0, 10)} ({booking.totalDays} days)
                    </span>
                    {booking.razorpayPaymentId && (
                      <span className="block mt-1 text-[11px] text-[#666]">
                        Razorpay Payment ID: {booking.razorpayPaymentId}
                      </span>
                    )}
                  </div>
                  <div className="text-right flex flex-col items-end gap-2">
                    <div className="font-black text-base">
                      ₹{(booking.totalAmount || 0).toLocaleString("en-IN")}
                    </div>
                    <span className="bg-[#eaf8ef] text-[#1f7a44] text-[10px] font-black px-2 py-[5px] rounded">
                      {booking.status} · {booking.paymentStatus || "Pending"}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        downloadBookingInvoice({ booking });
                        toast.success("Invoice downloaded!");
                      }}
                      className="px-3 py-1.5 bg-[#172033] text-white border-none rounded text-[10px] font-extrabold cursor-pointer hover:bg-[#ff571b] transition-colors"
                    >
                      ↓ DOWNLOAD INVOICE
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
      <Footer />
    </>
  );
}
