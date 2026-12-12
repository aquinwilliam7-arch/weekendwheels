import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";

import Navbar from "../home/navbar";
import Footer from "../home/footer";
import { useCartWishlist } from "../context/CartWishlistContext";
import { loadRazorpayScript } from "../utils/loadRazorpay";
import { useAuth } from "../context/authContext";
import { parseJsonResponse } from "../admin/adminApi";
import { downloadBookingInvoice } from "../utils/invoiceGenerator";

const API_BASE_URL = "http://localhost:5000/api";
const PICKUP_LOCATIONS = ["Ernakulam", "Kakkanad", "Aluva", "Fort Kochi"];

function formatLocalDate(offsetDays = 0) {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export default function BookingCheckout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { cart: contextCart, clearCart } = useCartWishlist();

  const checkoutState = location.state || {};
  const selectedBikes =
    Array.isArray(checkoutState.cart) && checkoutState.cart.length > 0
      ? checkoutState.cart
      : contextCart;

  const [pickupDate, setPickupDate] = useState(
    checkoutState.pickupDate || formatLocalDate(0)
  );
  const [returnDate, setReturnDate] = useState(
    checkoutState.returnDate || formatLocalDate(1)
  );
  const [pickupLocation, setPickupLocation] = useState(
    checkoutState.pickupLocation || "Ernakulam"
  );
  const [couponInput, setCouponInput] = useState(
    checkoutState.couponCode ? String(checkoutState.couponCode).toUpperCase() : ""
  );
  const [appliedCoupon, setAppliedCoupon] = useState(
    checkoutState.couponCode ? String(checkoutState.couponCode).toUpperCase() : ""
  );
  const [couponDiscount, setCouponDiscount] = useState(
    checkoutState.discount || 0
  );
  const [couponLoading, setCouponLoading] = useState(false);

  const { user, loading: authLoading, token: authToken } = useAuth();
  const authError =
    !authLoading && !user
      ? "Please log in to complete your booking and payment."
      : "";

  const [paying, setPaying] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState("");
  const [confirmation, setConfirmation] = useState(null);

  const start = new Date(`${pickupDate}T00:00:00`);
  const end = new Date(`${returnDate}T00:00:00`);
  const hasValidDates =
    pickupDate &&
    returnDate &&
    !Number.isNaN(start.getTime()) &&
    !Number.isNaN(end.getTime()) &&
    end > start;

  const rentalDays = hasValidDates
    ? Math.max(1, Math.ceil((end - start) / (1000 * 60 * 60 * 24)))
    : 1;

  const rentalTotal = selectedBikes.reduce(
    (sum, bike) => sum + bike.price * rentalDays,
    0
  );
  const gst = Math.round(rentalTotal * 0.18);
  const discount = appliedCoupon
    ? Math.min(rentalTotal, couponDiscount)
    : 0;
  const grandTotal = Math.max(0, rentalTotal + gst - discount);

  useEffect(() => {
    if (!appliedCoupon || rentalTotal <= 0) return;

    let cancelled = false;
    const syncCoupon = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/coupons/validate`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code: appliedCoupon, subtotal: rentalTotal }),
        });
        const data = await response.json();
        if (!cancelled) {
          if (response.ok && data.success) {
            setCouponDiscount(data.coupon.discountAmount || 0);
          } else {
            setAppliedCoupon("");
            setCouponDiscount(0);
          }
        }
      } catch {
        // Keep existing discount if validation request fails transiently
      }
    };

    syncCoupon();
    return () => {
      cancelled = true;
    };
  }, [appliedCoupon, rentalTotal]);

  const handleApplyCoupon = async () => {
    const code = couponInput.trim().toUpperCase();
    if (!code) {
      toast.warning("Please enter a promo code.");
      return;
    }

    try {
      setCouponLoading(true);
      const response = await fetch(`${API_BASE_URL}/coupons/validate`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          code,
          subtotal: rentalTotal,
        }),
      });
      const data = await parseJsonResponse(response);

      if (!response.ok || !data.success) {
        const msg = data.message || "Invalid promo code.";
        setAppliedCoupon("");
        setCouponDiscount(0);
        setError(msg);
        toast.error(msg);
        return;
      }

      setAppliedCoupon(data.coupon.code);
      setCouponDiscount(data.coupon.discountAmount || 0);
      setError("");
      toast.success(`Coupon ${data.coupon.code} applied!`);
    } catch (err) {
      const msg = err.message || "Unable to validate promo code right now.";
      setError(msg);
      toast.error(msg);
    } finally {
      setCouponLoading(false);
    }
  };

  const reportFailureToBackend = async (token, orderId, reason) => {
    try {
      await fetch(`${API_BASE_URL}/payments/failure`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          razorpay_order_id: orderId,
          reason,
        }),
      });
    } catch {
      // Non-blocking audit call
    }
  };

  const handleRazorpayCheckout = async () => {
    setError("");

    const token = authToken || localStorage.getItem("token");
    if (!token || !user) {
      const msg = "Please log in first to proceed with Razorpay payment.";
      setError(msg);
      toast.warning(msg);
      return;
    }

    if (selectedBikes.length === 0) {
      const msg = "Your cart is empty.";
      setError(msg);
      toast.warning(msg);
      return;
    }

    if (!hasValidDates) {
      const msg = "Please choose a return date after the pickup date.";
      setError(msg);
      toast.warning(msg);
      return;
    }

    try {
      setPaying(true);

      const scriptLoaded = await loadRazorpayScript();
      if (!scriptLoaded || !window.Razorpay) {
        throw new Error(
          "Unable to load Razorpay Checkout SDK. Check your internet connection and try again."
        );
      }

      const orderResponse = await fetch(`${API_BASE_URL}/payments/create-order`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          bikeIds: selectedBikes.map((bike) => bike._id),
          startDate: pickupDate,
          endDate: returnDate,
          pickupLocation,
          couponCode: appliedCoupon,
        }),
      });

      const orderData = await orderResponse.json();
      if (!orderResponse.ok || !orderData.success) {
        throw new Error(
          orderData.message || "Unable to initialize Razorpay order."
        );
      }

      const options = {
        key: orderData.keyId,
        amount: orderData.order.amount,
        currency: orderData.order.currency || "INR",
        name: "Weekend Wheels",
        description: `Bike Rental (${selectedBikes.length} vehicle${
          selectedBikes.length > 1 ? "s" : ""
        }, ${rentalDays} day${rentalDays > 1 ? "s" : ""})`,
        order_id: orderData.order.id,
        prefill: {
          name: user.fullName || "",
          email: user.email || "",
          contact: user.phone || "",
        },
        notes: {
          pickupLocation,
          pickupDate,
          returnDate,
        },
        theme: {
          color: "#ff571b",
        },
        handler: async (razorpayResponse) => {
          try {
            setVerifying(true);
            setError("");

            const verifyRes = await fetch(`${API_BASE_URL}/payments/verify`, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
              },
              body: JSON.stringify({
                razorpay_order_id: razorpayResponse.razorpay_order_id,
                razorpay_payment_id: razorpayResponse.razorpay_payment_id,
                razorpay_signature: razorpayResponse.razorpay_signature,
              }),
            });

            const verifyData = await verifyRes.json();
            if (!verifyRes.ok || !verifyData.success) {
              throw new Error(
                verifyData.message || "Payment verification failed."
              );
            }

            clearCart();
            toast.success("Payment verified! Booking confirmed.");
            setConfirmation({
              payment: verifyData.payment,
              bookings: verifyData.bookings || [],
            });
          } catch (verifyErr) {
            setError(verifyErr.message);
            toast.error(verifyErr.message);
          } finally {
            setVerifying(false);
            setPaying(false);
          }
        },
        modal: {
          ondismiss: () => {
            setPaying(false);
            toast.info("Payment window closed.");
          },
        },
      };

      const razorpayInstance = new window.Razorpay(options);

      razorpayInstance.on("payment.failed", (failureEvent) => {
        const description =
          failureEvent?.error?.description ||
          failureEvent?.error?.reason ||
          "Payment failed in Razorpay checkout.";
        setError(description);
        toast.error(description);
        setPaying(false);
        reportFailureToBackend(token, orderData.order.id, description);
      });

      razorpayInstance.open();
    } catch (err) {
      setError(err.message);
      toast.error(err.message);
      setPaying(false);
    }
  };

  const cardClass =
    "bg-white border border-[#e9e9e9] rounded-md p-[18px] shadow-[0_3px_12px_rgba(0,0,0,0.025)]";
  const cardHeadingClass = "text-xs font-black mt-0 mb-3.5 text-[#222]";
  const primaryBtnClass =
    "px-[18px] py-3 bg-[#ff571b] text-white border-none rounded text-[11px] font-black cursor-pointer";
  const secondaryBtnClass =
    "px-[18px] py-3 bg-white text-[#333] border border-[#ccc] rounded text-[11px] font-black cursor-pointer";

  return (
    <>
      <Navbar />

      <section className="min-h-screen px-[3%] py-6 bg-[#f4f6f8] text-[#252525] font-inter box-border">
        <div className="text-[10px] text-[#888] font-semibold mb-4">
          <Link to="/home" className="text-[#777] no-underline hover:text-[#ff571b]">HOME</Link> /{" "}
          <Link to="/cart" className="text-[#777] no-underline hover:text-[#ff571b]">RENTAL CART</Link> /{" "}
          <strong className="text-[#222]">RAZORPAY CHECKOUT</strong>
        </div>

        {confirmation ? (
          <div className="bg-white border border-[#e8e8e8] rounded-md px-7 py-10 max-w-[780px] my-5 mx-auto">
            <div className="inline-block bg-[#eaf8ef] text-[#1f7a44] text-[10px] font-black px-2.5 py-1.5 rounded mb-3">
              ✓ PAYMENT VERIFIED
            </div>
            <h1 className="mt-0 mb-2 text-2xl font-black">BOOKING CONFIRMED!</h1>
            <p className="mt-0 mb-[22px] text-[#666] text-[13px]">
              Your Razorpay payment was verified and your Weekend Wheels ride is
              locked in.
            </p>

            <div className="grid grid-cols-2 max-[850px]:grid-cols-1 gap-3 mb-[22px]">
              <div className="bg-[#f8f9fa] p-3 rounded">
                <span className="block text-[9px] font-extrabold text-[#888] mb-1">RAZORPAY PAYMENT ID</span>
                <strong className="text-xs break-all">{confirmation.payment?.razorpayPaymentId}</strong>
              </div>
              <div className="bg-[#f8f9fa] p-3 rounded">
                <span className="block text-[9px] font-extrabold text-[#888] mb-1">RAZORPAY ORDER ID</span>
                <strong className="text-xs break-all">{confirmation.payment?.razorpayOrderId}</strong>
              </div>
              <div className="bg-[#f8f9fa] p-3 rounded">
                <span className="block text-[9px] font-extrabold text-[#888] mb-1">PICKUP HUB</span>
                <strong className="text-xs break-all">{confirmation.payment?.pickupLocation}</strong>
              </div>
              <div className="bg-[#f8f9fa] p-3 rounded">
                <span className="block text-[9px] font-extrabold text-[#888] mb-1">AMOUNT PAID</span>
                <strong className="text-xs break-all">
                  ₹{(confirmation.payment?.amount || 0).toLocaleString("en-IN")}
                </strong>
              </div>
            </div>

            <div>
              <h3 className="text-[11px] font-black mt-0 mb-2.5">CONFIRMED VEHICLES</h3>
              {confirmation.bookings.map((booking) => (
                <div
                  className="flex justify-between items-center p-3 border border-[#eee] rounded mb-2"
                  key={booking._id}
                >
                  <div>
                    <strong className="block text-[13px] mb-1">{booking.bike?.name || "Booked Bike"}</strong>
                    <span className="text-[11px] text-[#666]">
                      {booking.bike?.category} · {booking.totalDays} day(s) ·{" "}
                      {String(booking.startDate).slice(0, 10)} to{" "}
                      {String(booking.endDate).slice(0, 10)}
                    </span>
                  </div>
                  <span className="bg-[#eaf8ef] text-[#1f7a44] text-[10px] font-black px-2 py-[5px] rounded">
                    {booking.status}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-3 mt-[22px]">
              <button
                type="button"
                className="px-[18px] py-3 bg-[#172033] text-white border-none rounded text-[11px] font-black cursor-pointer hover:bg-[#263449]"
                onClick={() => {
                  downloadBookingInvoice({
                    payment: confirmation.payment,
                    bookings: confirmation.bookings,
                    user,
                  });
                  toast.success("Invoice downloaded!");
                }}
              >
                ↓ DOWNLOAD INVOICE (PDF)
              </button>
              <button
                className={primaryBtnClass}
                onClick={() => navigate("/profile/bookings")}
              >
                VIEW MY BOOKINGS →
              </button>
              <button
                className={secondaryBtnClass}
                onClick={() => navigate("/bikes")}
              >
                BROWSE MORE BIKES
              </button>
            </div>
          </div>
        ) : selectedBikes.length === 0 ? (
          <div className="bg-white border border-[#e8e8e8] rounded-md px-7 py-10 max-w-[780px] my-5 mx-auto text-center">
            <h2 className="text-lg font-bold mb-2">No bikes selected for checkout</h2>
            <p className="text-xs text-[#666] mb-4">Add a bike to your rental cart before proceeding to payment.</p>
            <button
              className={primaryBtnClass}
              onClick={() => navigate("/bikes")}
            >
              EXPLORE BIKES →
            </button>
          </div>
        ) : (
          <>
            <div className="flex justify-between items-center gap-4 mb-6">
              <div>
                <p className="text-[#ff571b] text-[10px] font-black tracking-[1px] mt-0 mb-1.5">
                  RAZORPAY SECURE PAYMENT GATEWAY
                </p>
                <h1 className="text-2xl font-black mt-0 mb-1.5">COMPLETE YOUR BOOKING</h1>
                <span className="text-xs text-[#666]">
                  Confirm pickup hub, rider details, and pay securely via UPI,
                  Cards, Netbanking, or Wallets.
                </span>
              </div>
              <div className="bg-[#edf8f1] text-[#1f7a44] px-3 py-[9px] rounded text-[10px] font-extrabold whitespace-nowrap">
                256-BIT ENCRYPTED · RAZORPAY
              </div>
            </div>

            <div className="grid grid-cols-[minmax(0,1.8fr)_minmax(290px,1fr)] max-[850px]:grid-cols-1 gap-5 items-start">
              {/* LEFT COLUMN */}
              <div className="flex flex-col gap-4">
                {/* RIDER DETAILS */}
                <div className={cardClass}>
                  <h2 className={cardHeadingClass}>1. RIDER VERIFICATION</h2>
                  {authLoading ? (
                    <p className="text-[#777] text-xs m-0">Loading rider profile...</p>
                  ) : authError ? (
                    <div className="bg-[#fff5f0] border border-[#ffd5c4] p-3.5 rounded">
                      <p className="mt-0 mb-3 text-[#b43b11] text-xs font-semibold">{authError}</p>
                      <button
                        className={primaryBtnClass}
                        onClick={() =>
                          navigate("/login", {
                            state: {
                              redirectTo: "/booking",
                              bookingState: {
                                cart: selectedBikes,
                                pickupDate,
                                returnDate,
                                pickupLocation,
                                couponCode: appliedCoupon,
                              },
                            },
                          })
                        }
                      >
                        LOG IN TO CONTINUE →
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 max-[850px]:grid-cols-1 gap-3.5">
                      <div className="bg-[#f8f9fa] px-3 py-2.5 rounded">
                        <span className="block text-[9px] font-extrabold text-[#888] mb-1">RIDER NAME</span>
                        <strong className="text-xs text-[#222] break-words">{user.fullName}</strong>
                      </div>
                      <div className="bg-[#f8f9fa] px-3 py-2.5 rounded">
                        <span className="block text-[9px] font-extrabold text-[#888] mb-1">EMAIL</span>
                        <strong className="text-xs text-[#222] break-words">{user.email}</strong>
                      </div>
                      <div className="bg-[#f8f9fa] px-3 py-2.5 rounded">
                        <span className="block text-[9px] font-extrabold text-[#888] mb-1">PHONE</span>
                        <strong className="text-xs text-[#222] break-words">{user.phone}</strong>
                      </div>
                      <div className="bg-[#f8f9fa] px-3 py-2.5 rounded">
                        <span className="block text-[9px] font-extrabold text-[#888] mb-1">DRIVING LICENCE</span>
                        <strong className="text-xs text-[#222] break-words">{user.drivingLicence}</strong>
                      </div>
                    </div>
                  )}
                </div>

                {/* PICKUP & DATES */}
                <div className={cardClass}>
                  <h2 className={cardHeadingClass}>2. PICKUP HUB & RENTAL SCHEDULE</h2>
                  <div className="grid grid-cols-3 max-[850px]:grid-cols-1 gap-3">
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="pickup-location" className="text-[9px] font-extrabold text-[#666]">PICKUP HUB</label>
                      <select
                        id="pickup-location"
                        value={pickupLocation}
                        onChange={(e) => setPickupLocation(e.target.value)}
                        className="p-2.5 border border-[#ddd] rounded text-xs bg-white"
                      >
                        {PICKUP_LOCATIONS.map((hub) => (
                          <option key={hub} value={hub}>
                            {hub}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="pickup-date" className="text-[9px] font-extrabold text-[#666]">PICKUP DATE</label>
                      <input
                        id="pickup-date"
                        type="date"
                        min={formatLocalDate(0)}
                        value={pickupDate}
                        onChange={(e) => setPickupDate(e.target.value)}
                        className="p-2.5 border border-[#ddd] rounded text-xs bg-white"
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="return-date" className="text-[9px] font-extrabold text-[#666]">RETURN DATE</label>
                      <input
                        id="return-date"
                        type="date"
                        min={pickupDate || formatLocalDate(0)}
                        value={returnDate}
                        onChange={(e) => setReturnDate(e.target.value)}
                        className="p-2.5 border border-[#ddd] rounded text-xs bg-white"
                      />
                    </div>
                  </div>
                </div>

                {/* VEHICLES */}
                <div className={cardClass}>
                  <h2 className={cardHeadingClass}>3. SELECTED MACHINES ({selectedBikes.length})</h2>
                  <div className="flex flex-col gap-3">
                    {selectedBikes.map((bike) => (
                      <div
                        className="grid grid-cols-[76px_minmax(0,1fr)_auto] gap-3.5 items-center p-2.5 bg-[#f8f9fa] rounded-[5px]"
                        key={bike._id}
                      >
                        <img
                          src={bike.image}
                          alt={bike.name}
                          className="w-[76px] h-[58px] object-contain bg-white rounded p-1"
                        />
                        <div>
                          <span className="block text-[9px] font-extrabold text-[#888] uppercase">
                            {bike.category} · {bike.type}
                          </span>
                          <strong className="block text-[13px] my-[3px]">{bike.name}</strong>
                          <p className="m-0 text-[11px] text-[#666]">
                            ₹{bike.price.toLocaleString("en-IN")} / day ×{" "}
                            {rentalDays} day{rentalDays > 1 ? "s" : ""}
                          </p>
                        </div>
                        <div className="text-[15px] font-black text-[#222]">
                          ₹{(bike.price * rentalDays).toLocaleString("en-IN")}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* RIGHT COLUMN - PAYMENT SUMMARY */}
              <aside className="bg-white border border-[#e8e8e8] rounded-md p-5 shadow-[0_3px_15px_rgba(0,0,0,0.04)]">
                <div className="flex justify-between items-center mb-[18px]">
                  <h2 className="m-0 text-xs font-black">PAYMENT SUMMARY</h2>
                  <span className="bg-[#f1f1f1] px-2 py-[5px] text-[9px] font-extrabold text-[#666]">
                    {rentalDays} DAYS
                  </span>
                </div>

                <div className="flex justify-between text-xs text-[#666] mb-[11px]">
                  <span>Rental Subtotal</span>
                  <strong className="text-[#222]">₹{rentalTotal.toLocaleString("en-IN")}</strong>
                </div>

                <div className="flex justify-between text-xs text-[#666] mb-[11px]">
                  <span>GST (18%)</span>
                  <strong className="text-[#222]">₹{gst.toLocaleString("en-IN")}</strong>
                </div>

                {discount > 0 && (
                  <div className="flex justify-between text-xs text-[#666] mb-[11px]">
                    <span>Promo ({appliedCoupon})</span>
                    <strong className="text-[#219653]">-₹{discount.toLocaleString("en-IN")}</strong>
                  </div>
                )}

                <div className="border-t border-dashed border-[#ddd] my-3.5" />

                <div className="mb-3.5">
                  <label htmlFor="checkout-coupon" className="block text-[#ff571b] text-[9px] font-black mb-1.5">
                    PROMO CODE
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      id="checkout-coupon"
                      type="text"
                      placeholder="Try WEEKEND5"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                      className="flex-1 min-w-0 p-[9px] border border-[#ddd] rounded text-[11px]"
                    />
                    <button
                      type="button"
                      disabled={couponLoading}
                      onClick={handleApplyCoupon}
                      className="px-3 border-none rounded bg-[#333] text-white text-[10px] font-extrabold cursor-pointer disabled:opacity-60"
                    >
                      {couponLoading ? "..." : "APPLY"}
                    </button>
                  </div>
                </div>

                <div className="bg-[#fff5f0] p-3.5 rounded mb-3.5">
                  <div className="flex justify-between items-center">
                    <span className="text-[10px] font-black text-[#d94b18]">TOTAL PAYABLE</span>
                    <strong className="text-[22px] font-black text-[#ff571b]">
                      ₹{grandTotal.toLocaleString("en-IN")}
                    </strong>
                  </div>
                  <p className="mt-1.5 mb-0 text-[10px] text-[#777] text-right">
                    Verified server-side before order creation
                  </p>
                </div>

                {error && (
                  <div className="bg-[#fdecec] border border-[#f5b8b8] text-[#b42318] text-[11px] font-semibold p-2.5 rounded mb-3">
                    {error}
                  </div>
                )}

                <button
                  className="w-full p-3.5 bg-[#ff571b] border-none rounded text-white text-[11px] font-black cursor-pointer hover:not-disabled:bg-[#e84912] disabled:opacity-60 disabled:cursor-not-allowed"
                  type="button"
                  disabled={paying || verifying || authLoading || !user}
                  onClick={handleRazorpayCheckout}
                >
                  {verifying
                    ? "VERIFYING PAYMENT..."
                    : paying
                    ? "OPENING RAZORPAY..."
                    : `PAY ₹${grandTotal.toLocaleString("en-IN")} WITH RAZORPAY →`}
                </button>

                <button
                  className="w-full mt-2.5 p-[11px] bg-white border border-[#ccc] rounded text-[#333] text-[10px] font-extrabold cursor-pointer"
                  type="button"
                  onClick={() => navigate("/cart")}
                >
                  ← BACK TO RENTAL CART
                </button>

                <p className="text-center text-[10px] text-[#888] mt-3 mb-0">
                  🔒 Powered by Razorpay · UPI, Credit/Debit Cards, Netbanking
                  & Wallets
                </p>
              </aside>
            </div>
          </>
        )}
      </section>

      <Footer />
    </>
  );
}
