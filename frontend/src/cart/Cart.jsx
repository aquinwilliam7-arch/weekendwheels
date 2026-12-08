
import { useState } from "react";
import { useNavigate } from "react-router-dom";

import Navbar from "../home/navbar";
import Footer from "../home/footer";
import { useCartWishlist } from "../context/CartWishlistContext";

import "./cart.css";

export default function Cart() {
  const { cart, removeFromCart } = useCartWishlist();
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
  const [couponApplied, setCouponApplied] = useState(false);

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

  const discount = couponApplied
    ? Math.round(rentalTotal * 0.05)
    : 0;

  const grandTotal =
    rentalTotal +
    addOns +
    damageWaiver +
    gst +
    securityDeposit -
    discount;

  // REMOVE BIKE
  const handleRemove = (bikeId) => {
    removeFromCart(bikeId);
  };

  // APPLY COUPON
  const handleCoupon = () => {
    if (coupon.trim().toUpperCase() === "WEEKEND5") {
      setCouponApplied(true);
      alert("Coupon applied successfully!");
    } else {
      setCouponApplied(false);
      alert("Invalid coupon code");
    }
  };

  // CONTINUE BROWSING
  const handleContinue = () => {
    navigate("/bikes");
  };

  // PROCEED TO BOOKING
  const handleBooking = () => {
    if (cart.length === 0) {
      alert("Your cart is empty!");
      return;
    }

    if (!pickupDate || !returnDate || returnDate <= pickupDate) {
      alert("Please select valid rental dates.");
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
        grandTotal,
      },
    });
  };

  return (
    <>
      <Navbar />

      <section className="ww-cart-page">

        {/* BREADCRUMB */}
        <div className="ww-cart-breadcrumb">
          HOME / FLEET BOOKING / <strong>YOUR RENTAL CART</strong>
        </div>

        {/* PAGE HEADING */}
        <div className="ww-cart-heading">
          <div>
            <p>SECURE CHECKOUT WORKSPACE</p>
            <h1>YOUR RENTAL CART</h1>
            <span>
              Review your selected machines, configure rental dates,
              and lock in your weekend trip.
            </span>
          </div>

          <div className="ww-cart-status">
            <span></span>
            Vehicles Reserved For {rentalDays} Days
          </div>
        </div>

        {cart.length === 0 ? (

          /* EMPTY CART */
          <div className="ww-empty-cart">
            <div className="ww-empty-icon">🛒</div>

            <h2>Your cart is empty</h2>

            <p>
              You haven't added any bikes to your rental cart yet.
            </p>

            <button onClick={handleContinue}>
              EXPLORE BIKES →
            </button>
          </div>

        ) : (

          <div className="ww-cart-layout">

            {/* LEFT SIDE */}
            <div className="ww-cart-left">

              {/* SELECTED BIKES */}
              {cart.map((bike) => (

                <div className="ww-cart-bike" key={bike._id}>

                  <div className="ww-cart-bike-image">
                    <img src={bike.image} alt={bike.name} />
                    <span>● AVAILABLE</span>
                  </div>

                  <div className="ww-cart-bike-details">

                    <div className="ww-cart-bike-top">
                      <div>
                        <p className="ww-cart-category">
                          {bike.category} · {bike.type}
                        </p>

                        <h2>{bike.name}</h2>
                      </div>

                      <div className="ww-cart-bike-price">
                        <strong>
                          ₹{(bike.price * rentalDays).toLocaleString("en-IN")}
                        </strong>
                        <span>
                          ₹{bike.price.toLocaleString("en-IN")} / day
                        </span>
                      </div>
                    </div>

                    <div className="ww-cart-date-details">
                      <div>
                        <span>PICKUP DATE</span>
                        <strong>{pickupDate}</strong>
                      </div>

                      <div>
                        <span>RETURN DATE</span>
                        <strong>{returnDate}</strong>
                      </div>

                      <div>
                        <span>DURATION</span>
                        <strong>{rentalDays} DAYS</strong>
                      </div>
                    </div>

                    <div className="ww-cart-bike-actions">

                      <button
                        onClick={() => setShowDates(!showDates)}
                      >
                        ✎ EDIT DATES
                      </button>

                      <button
                        className="ww-remove-bike"
                        onClick={() => handleRemove(bike._id)}
                      >
                        ♡ REMOVE
                      </button>

                    </div>

                    <div className="ww-cart-bike-id">
                      ID: {bike._id}
                    </div>

                  </div>
                </div>

              ))}

              {/* EDIT RENTAL DATES */}
              {showDates && (
                <div className="ww-cart-date-editor">
                  <h3>EDIT RENTAL DATES</h3>

                  <div>
                    <label>Pickup Date</label>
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
                    />
                  </div>

                  <div>
                    <label>Return Date</label>
                    <input
                      type="date"
                      min={pickupDate || getToday()}
                      value={returnDate}
                      onChange={(e) =>
                        setReturnDate(e.target.value)
                      }
                    />
                  </div>

                  <button onClick={() => setShowDates(false)}>
                    SAVE DATES
                  </button>
                </div>
              )}

              {/* CART ACTIONS */}
              <div className="ww-cart-bottom-actions">
                <button onClick={handleContinue}>
                  ← CONTINUE BROWSING BIKES
                </button>

                <button
                  className="ww-empty-cart-btn"
                  onClick={() => {
                    if (window.confirm("Remove all bikes from your cart?")) {
                      cart.forEach((bike) =>
                        removeFromCart(bike._id)
                      );
                    }
                  }}
                >
                  ✕ EMPTY CART
                </button>
              </div>

              {/* BENEFITS */}
              <div className="ww-cart-benefits">

                <div>
                  <span>◷</span>
                  <strong>24H CANCELLATION</strong>
                  <p>100% refund up to 24 hours before scheduled departure.</p>
                </div>

                <div>
                  <span>✓</span>
                  <strong>ZERO CASH DEPOSIT</strong>
                  <p>Instant paperwork with verified rider authentication.</p>
                </div>

                <div>
                  <span>♢</span>
                  <strong>COMPREHENSIVE COVER</strong>
                  <p>All machine rentals include 24/7 roadside assistance.</p>
                </div>

              </div>

            </div>

            {/* RIGHT SIDE - SUMMARY */}
            <aside className="ww-cart-summary">

              <div className="ww-summary-heading">
                <h2>RENTAL COST SUMMARY</h2>
                <span>{cart.length} VEHICLES</span>
              </div>

              <div className="ww-summary-row">
                <span>Vehicle Rentals ({rentalDays} Days)</span>
                <strong>
                  ₹{rentalTotal.toLocaleString("en-IN")}
                </strong>
              </div>

              <div className="ww-summary-row">
                <span>Selected Add-ons</span>
                <strong>₹{addOns.toLocaleString("en-IN")}</strong>
              </div>

              <div className="ww-summary-row">
                <span>Damage Waiver</span>
                <strong>₹{damageWaiver.toLocaleString("en-IN")}</strong>
              </div>

              <div className="ww-summary-row">
                <span>GST (18%)</span>
                <strong>₹{gst.toLocaleString("en-IN")}</strong>
              </div>

              <div className="ww-summary-divider"></div>

              {/* COUPON */}
              <div className="ww-coupon">
                <label>PROMOTIONAL VOUCHER</label>

                <div>
                  <input
                    type="text"
                    placeholder="Enter coupon"
                    value={coupon}
                    onChange={(e) => {
                      setCoupon(e.target.value);
                      setCouponApplied(false);
                    }}
                  />

                  <button onClick={handleCoupon}>
                    APPLY
                  </button>
                </div>

                {couponApplied && (
                  <p>✓ WEEKEND5 - 5% discount applied</p>
                )}
              </div>

              {discount > 0 && (
                <div className="ww-summary-row ww-discount-row">
                  <span>Coupon Discount</span>
                  <strong>
                    -₹{discount.toLocaleString("en-IN")}
                  </strong>
                </div>
              )}

              <div className="ww-summary-total">
                <div>
                  <span>ESTIMATED TOTAL</span>
                  <strong>
                    ₹{grandTotal.toLocaleString("en-IN")}
                  </strong>
                </div>

                <p>Incl. taxes & applicable charges</p>
              </div>

              <button
                className="ww-proceed-btn"
                onClick={handleBooking}
              >
                PROCEED TO BOOKING →
              </button>

              <p className="ww-secure-text">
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
