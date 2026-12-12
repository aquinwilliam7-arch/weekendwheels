
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";

import Navbar from "../home/navbar";
import Footer from "../home/footer";
import { useCartWishlist } from "../context/CartWishlistContext";
import { useModal } from "../context/modalContext";
import { parseJsonResponse } from "../admin/adminApi";

export default function Cart() {
  const { cart, removeFromCart } = useCartWishlist();
  const { showModal } = useModal();
  const navigate = useNavigate();

  const getToday = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  };

  const getTomorrow = () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);

    const year = tomorrow.getFullYear();
    const month = String(tomorrow.getMonth() + 1).padStart(2, "0");
    const day = String(tomorrow.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  };

  const [pickupDate, setPickupDate] = useState(getToday());
  const [returnDate, setReturnDate] = useState(getTomorrow());
  const [showDates, setShowDates] = useState(false);

  const [coupon, setCoupon] = useState("");
  const [appliedCouponData, setAppliedCouponData] = useState(null);
  const [couponLoading, setCouponLoading] = useState(false);

  // CALCULATE RENTAL DAYS
  const startDate = new Date(`${pickupDate}T00:00:00`);
  const endDate = new Date(`${returnDate}T00:00:00`);

  const rentalDays = Math.max(
    1,
    Math.ceil(
      (endDate - startDate) / (1000 * 60 * 60 * 24)
    )
  );

  // CALCULATE RENTAL AMOUNT
  const rentalTotal = cart.reduce(
    (total, bike) => total + bike.price * rentalDays,
    0
  );

  // ESTIMATED CHARGES
  const addOns = 0;
  const damageWaiver = 0;
  const gst = Math.round(
    (rentalTotal + addOns + damageWaiver) * 0.18
  );

  const securityDeposit = 0;

  const discount = appliedCouponData
    ? Math.min(rentalTotal, appliedCouponData.discountAmount || 0)
    : 0;

  const grandTotal = Math.max(
    0,
    rentalTotal +
      addOns +
      damageWaiver +
      gst +
      securityDeposit -
      discount
  );

  // REMOVE BIKE
  const handleRemove = (bikeId) => {
    removeFromCart(bikeId);
    toast.info("Bike removed from cart.");
  };

  // APPLY COUPON
  const handleCoupon = async () => {
    const code = coupon.trim().toUpperCase();
    if (!code) {
      toast.warning("Please enter a coupon code.");
      return;
    }

    try {
      setCouponLoading(true);
      const response = await fetch("http://localhost:5000/api/coupons/validate", {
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
        setAppliedCouponData(null);
        toast.error(data.message || "Invalid coupon code");
        return;
      }

      setAppliedCouponData(data.coupon);
      toast.success(`Coupon ${data.coupon.code} applied!`);
    } catch (err) {
      setAppliedCouponData(null);
      toast.error(err.message || "Unable to validate coupon right now.");
    } finally {
      setCouponLoading(false);
    }
  };

  // CONTINUE BROWSING
  const handleContinue = () => {
    navigate("/bikes");
  };

  // PROCEED TO BOOKING
  const handleBooking = () => {
    if (cart.length === 0) {
      toast.warning("Your cart is empty!");
      return;
    }

    if (!pickupDate || !returnDate || returnDate <= pickupDate) {
      toast.warning("Please select valid rental dates.");
      return;
    }

    navigate("/booking", {
      state: {
        cart,
        pickupDate,
        returnDate,
        rentalDays,
        rentalTotal,
        gst,
        discount,
        couponCode: appliedCouponData?.code || "",
        grandTotal,
      },
    });
  };

  const summaryRowClass =
    "flex justify-between gap-2.5 mb-[13px] text-[#777] text-[9px] [&_strong]:text-[#333] [&_strong]:text-[9px] [&_strong]:whitespace-nowrap";
  const benefitItemClass = "relative pl-[25px]";
  const benefitBadgeClass =
    "absolute left-0 top-0 text-[#ff571b] bg-white w-[18px] h-[18px] flex justify-center items-center rounded-full text-[10px]";

  return (
    <>
      <Navbar />

      <section className="min-h-screen px-[2.2%] py-[22px] max-[600px]:px-[4%] max-[600px]:py-[18px] bg-[#f4f6f8] text-[#252525] font-inter box-border">

        {/* BREADCRUMB */}
        <div className="text-[9px] text-[#888] font-semibold mb-[15px]">
          HOME / FLEET BOOKING / <strong className="text-[#222]">YOUR RENTAL CART</strong>
        </div>

        {/* PAGE HEADING */}
        <div className="flex max-[600px]:flex-col items-center max-[600px]:items-start justify-between gap-[15px] mb-[25px]">
          <div>
            <p className="text-[#ff571b] text-[9px] font-black tracking-[1px] mt-0 mb-[5px]">
              SECURE CHECKOUT WORKSPACE
            </p>
            <h1 className="text-[23px] max-[600px]:text-xl font-black mt-0 mb-[5px] tracking-[-0.5px]">
              YOUR RENTAL CART
            </h1>
            <span className="text-[10px] text-[#777]">
              Review your selected machines, configure rental dates,
              and lock in your weekend trip.
            </span>
          </div>

          <div className="bg-[#edf8f1] px-3 py-[9px] rounded text-[9px] text-[#555] whitespace-nowrap">
            <span className="inline-block w-[7px] h-[7px] bg-[#27ae60] rounded-full mr-[5px]"></span>
            Vehicles Reserved For {rentalDays} Days
          </div>
        </div>

        {cart.length === 0 ? (

          /* EMPTY CART */
          <div className="bg-white px-5 py-[65px] text-center border border-[#eee] rounded-md">
            <div className="text-[40px] mb-[15px]">🛒</div>

            <h2 className="text-xl font-bold mt-0 mb-2">Your cart is empty</h2>

            <p className="text-[#888] text-xs">
              You haven't added any bikes to your rental cart yet.
            </p>

            <button
              onClick={handleContinue}
              className="mt-[15px] px-[22px] py-[13px] bg-[#ff571b] border-none text-white text-[10px] font-black cursor-pointer"
            >
              EXPLORE BIKES →
            </button>
          </div>

        ) : (

          <div className="grid grid-cols-[minmax(0,2fr)_minmax(260px,1fr)] max-[850px]:grid-cols-1 gap-5 items-start">

            {/* LEFT SIDE */}
            <div className="min-w-0">

              {/* SELECTED BIKES */}
              {cart.map((bike) => (

                <div
                  className="grid grid-cols-[145px_minmax(0,1fr)] max-[600px]:grid-cols-1 gap-[15px] bg-white p-[13px] mb-3.5 border border-[#e9e9e9] rounded-md shadow-[0_3px_12px_rgba(0,0,0,0.025)]"
                  key={bike._id}
                >

                  <div className="relative h-[125px] max-[600px]:h-[190px] bg-[#f5f5f5] overflow-hidden rounded">
                    <img src={bike.image} alt={bike.name} className="w-full h-full object-contain" />
                    <span className="absolute top-[7px] left-[7px] px-1.5 py-1 bg-[#eaf8ef] text-[#219653] text-[7px] font-black rounded-[3px]">
                      ● AVAILABLE
                    </span>
                  </div>

                  <div className="min-w-0 relative">

                    <div className="flex justify-between gap-2.5">
                      <div>
                        <p className="text-[#999] text-[8px] font-extrabold uppercase mt-0.5 mb-[5px]">
                          {bike.category} · {bike.type}
                        </p>

                        <h2 className="text-xs font-black m-0 uppercase">{bike.name}</h2>
                      </div>

                      <div className="flex flex-col items-end shrink-0">
                        <strong className="text-[#222] text-[15px] font-black">
                          ₹{(bike.price * rentalDays).toLocaleString("en-IN")}
                        </strong>
                        <span className="text-[#888] text-[9px] mt-[3px]">
                          ₹{bike.price.toLocaleString("en-IN")} / day
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-5 max-[600px]:gap-3 bg-[#f8f9fa] p-[9px] mt-[13px] rounded-[3px]">
                      <div className="flex flex-col gap-1">
                        <span className="text-[#999] text-[7px] font-extrabold">PICKUP DATE</span>
                        <strong className="text-[#333] text-[9px] font-bold">{pickupDate}</strong>
                      </div>

                      <div className="flex flex-col gap-1">
                        <span className="text-[#999] text-[7px] font-extrabold">RETURN DATE</span>
                        <strong className="text-[#333] text-[9px] font-bold">{returnDate}</strong>
                      </div>

                      <div className="flex flex-col gap-1">
                        <span className="text-[#999] text-[7px] font-extrabold">DURATION</span>
                        <strong className="text-[#333] text-[9px] font-bold">{rentalDays} DAYS</strong>
                      </div>
                    </div>

                    <div className="flex gap-[18px] mt-3">

                      <button
                        onClick={() => setShowDates(!showDates)}
                        className="bg-transparent border-none p-0 text-[#ff571b] text-[8px] font-black cursor-pointer hover:underline"
                      >
                        ✎ EDIT DATES
                      </button>

                      <button
                        className="bg-transparent border-none p-0 text-[#777] text-[8px] font-black cursor-pointer hover:underline"
                        onClick={() => handleRemove(bike._id)}
                      >
                        ♡ REMOVE
                      </button>

                    </div>

                    <div className="absolute right-0 bottom-0 max-[600px]:static max-[600px]:mt-2.5 text-[#aaa] text-[7px]">
                      ID: {bike._id}
                    </div>

                  </div>
                </div>

              ))}

              {/* EDIT RENTAL DATES */}
              {showDates && (
                <div className="flex flex-wrap items-end gap-3 bg-white border border-[#eee] p-[18px] mb-[15px]">
                  <h3 className="w-full text-xs font-bold m-0">EDIT RENTAL DATES</h3>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[9px] font-bold">Pickup Date</label>
                    <input
                      type="date"
                      min={getToday()}
                      value={pickupDate}
                      onChange={(e) => {
                        setPickupDate(e.target.value);

                        if (e.target.value >= returnDate) {
                          const nextDay = new Date(
                            `${e.target.value}T00:00:00`
                          );

                          nextDay.setDate(nextDay.getDate() + 1);

                          const year = nextDay.getFullYear();
                          const month = String(
                            nextDay.getMonth() + 1
                          ).padStart(2, "0");
                          const day = String(
                            nextDay.getDate()
                          ).padStart(2, "0");

                          setReturnDate(
                            `${year}-${month}-${day}`
                          );
                        }
                      }}
                      className="p-[9px] border border-[#ddd] rounded-[3px] text-[11px]"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[9px] font-bold">Return Date</label>
                    <input
                      type="date"
                      min={pickupDate || getToday()}
                      value={returnDate}
                      onChange={(e) =>
                        setReturnDate(e.target.value)
                      }
                      className="p-[9px] border border-[#ddd] rounded-[3px] text-[11px]"
                    />
                  </div>

                  <button
                    onClick={() => {
                      setShowDates(false);
                      toast.success("Rental dates updated.");
                    }}
                    className="px-4 py-2.5 border-none bg-[#ff571b] text-white text-[9px] font-extrabold cursor-pointer"
                  >
                    SAVE DATES
                  </button>
                </div>
              )}

              {/* CART ACTIONS */}
              <div className="flex justify-between items-center my-[18px] max-[600px]:gap-2">
                <button
                  onClick={handleContinue}
                  className="px-[13px] py-2.5 bg-white border border-[#bbb] rounded text-[#333] text-[8px] max-[600px]:text-[7px] font-black cursor-pointer hover:border-[#ff571b] hover:text-[#ff571b]"
                >
                  ← CONTINUE BROWSING BIKES
                </button>

                <button
                  className="px-[13px] py-2.5 border-none bg-transparent text-[#ff571b] text-[8px] max-[600px]:text-[7px] font-black cursor-pointer"
                  onClick={() => {
                    showModal({
                      title: "Empty Cart",
                      message: "Remove all bikes from your cart?",
                      type: "warning",
                      showCancel: true,
                      confirmText: "Empty Cart",
                      cancelText: "Keep Bikes",
                      onConfirm: () => {
                        cart.forEach((bike) =>
                          removeFromCart(bike._id)
                        );
                        toast.info("Cart emptied.");
                      },
                    });
                  }}
                >
                  ✕ EMPTY CART
                </button>
              </div>

              {/* BENEFITS */}
              <div className="grid grid-cols-3 max-[600px]:grid-cols-1 gap-3 bg-[#edf0f2] p-3.5 rounded-[5px]">

                <div className={benefitItemClass}>
                  <span className={benefitBadgeClass}>◷</span>
                  <strong className="block text-[#333] text-[8px] font-black">24H CANCELLATION</strong>
                  <p className="text-[#888] text-[8px] leading-[1.5] mt-[5px] mb-0">
                    100% refund up to 24 hours before scheduled departure.
                  </p>
                </div>

                <div className={benefitItemClass}>
                  <span className={benefitBadgeClass}>✓</span>
                  <strong className="block text-[#333] text-[8px] font-black">ZERO CASH DEPOSIT</strong>
                  <p className="text-[#888] text-[8px] leading-[1.5] mt-[5px] mb-0">
                    Instant paperwork with verified rider authentication.
                  </p>
                </div>

                <div className={benefitItemClass}>
                  <span className={benefitBadgeClass}>♢</span>
                  <strong className="block text-[#333] text-[8px] font-black">COMPREHENSIVE COVER</strong>
                  <p className="text-[#888] text-[8px] leading-[1.5] mt-[5px] mb-0">
                    All machine rentals include 24/7 roadside assistance.
                  </p>
                </div>

              </div>

            </div>

            {/* RIGHT SIDE - SUMMARY */}
            <aside className="bg-white p-[17px] border border-[#e8e8e8] rounded-md shadow-[0_3px_15px_rgba(0,0,0,0.04)]">

              <div className="flex justify-between items-center gap-2 mb-5">
                <h2 className="text-[11px] font-black m-0">RENTAL COST SUMMARY</h2>
                <span className="bg-[#f1f1f1] px-[7px] py-[5px] text-[#777] text-[7px] font-extrabold whitespace-nowrap">
                  {cart.length} VEHICLES
                </span>
              </div>

              <div className={summaryRowClass}>
                <span>Vehicle Rentals ({rentalDays} Days)</span>
                <strong>
                  ₹{rentalTotal.toLocaleString("en-IN")}
                </strong>
              </div>

              <div className={summaryRowClass}>
                <span>Selected Add-ons</span>
                <strong>₹{addOns.toLocaleString("en-IN")}</strong>
              </div>

              <div className={summaryRowClass}>
                <span>Damage Waiver</span>
                <strong>₹{damageWaiver.toLocaleString("en-IN")}</strong>
              </div>

              <div className={summaryRowClass}>
                <span>GST (18%)</span>
                <strong>₹{gst.toLocaleString("en-IN")}</strong>
              </div>

              <div className="border-t border-dashed border-[#ddd] my-4"></div>

              {/* COUPON */}
              <div className="my-4">
                <label className="block text-[#ff571b] text-[8px] font-black mb-2">
                  PROMOTIONAL VOUCHER
                </label>

                <div className="flex gap-1.5">
                  <input
                    type="text"
                    placeholder="Enter coupon"
                    value={coupon}
                    onChange={(e) => {
                      setCoupon(e.target.value.toUpperCase());
                      setAppliedCouponData(null);
                    }}
                    className="flex-1 min-w-0 p-[9px] border border-[#ddd] rounded-[3px] outline-none text-[9px] focus:border-[#ff571b]"
                  />

                  <button
                    onClick={handleCoupon}
                    disabled={couponLoading}
                    className="px-[11px] border-none bg-[#333] text-white text-[8px] font-black cursor-pointer disabled:opacity-60"
                  >
                    {couponLoading ? "..." : "APPLY"}
                  </button>
                </div>

                {appliedCouponData && (
                  <p className="text-[#219653] text-[9px] mt-2">
                    ✓ {appliedCouponData.code} applied (-₹{discount.toLocaleString("en-IN")})
                  </p>
                )}
              </div>

              {discount > 0 && (
                <div className="flex justify-between gap-2.5 mb-[13px] text-[#777] text-[9px] [&_strong]:text-[#219653] [&_strong]:text-[9px] [&_strong]:whitespace-nowrap">
                  <span>Coupon Discount</span>
                  <strong>
                    -₹{discount.toLocaleString("en-IN")}
                  </strong>
                </div>
              )}

              <div className="bg-[#fff5f0] p-[13px] mt-[17px] rounded">
                <div className="flex justify-between items-center gap-2">
                  <span className="text-[#d94b18] text-[8px] font-black">ESTIMATED TOTAL</span>
                  <strong className="text-[#ff571b] text-xl font-black">
                    ₹{grandTotal.toLocaleString("en-IN")}
                  </strong>
                </div>

                <p className="text-[#888] text-[8px] mt-1.5 mb-0 text-right">
                  Incl. taxes & applicable charges
                </p>
              </div>

              <button
                className="w-full mt-[15px] p-3.5 bg-[#ff571b] border-none rounded text-white text-[10px] font-black cursor-pointer transition-all duration-200 hover:bg-[#e84912]"
                onClick={handleBooking}
              >
                PROCEED TO BOOKING →
              </button>

              <p className="text-[#999] text-[7px] text-center mt-3">
                🔒 SECURE CHECKOUT · YOUR DETAILS ARE PROTECTED
              </p>

            </aside>

          </div>
        )}

      </section>

      <Footer />
    </>
  );
}
