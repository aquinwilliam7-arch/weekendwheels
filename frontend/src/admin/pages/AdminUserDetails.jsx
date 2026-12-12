import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import AdminSidebar from "../components/AdminSidebar";
import AdminNavbar from "../components/AdminNavbar";
import { adminFetch } from "../adminApi";
import "./AdminUserDetails.css";

const BOOKING_STATUS_FILTERS = [
  "All",
  "Pending",
  "Confirmed",
  "Completed",
  "Cancelled",
];

function getInitials(name) {
  if (!name) return "WW";
  const parts = String(name).trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function formatDate(dateValue, fallback = "Not provided") {
  if (!dateValue) return fallback;
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return fallback;
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

function formatDateTime(dateValue, fallback = "Not provided") {
  if (!dateValue) return fallback;
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return fallback;
  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getBookingBadgeClass(status) {
  switch (status) {
    case "Completed":
      return "aud-badge aud-badge--green";
    case "Confirmed":
      return "aud-badge aud-badge--blue";
    case "Cancelled":
      return "aud-badge aud-badge--red";
    default:
      return "aud-badge aud-badge--orange";
  }
}

function getPaymentBadgeClass(status) {
  switch (status) {
    case "Paid":
      return "aud-badge aud-badge--green";
    case "Failed":
      return "aud-badge aud-badge--red";
    case "Refunded":
      return "aud-badge aud-badge--blue";
    default:
      return "aud-badge aud-badge--orange";
  }
}

export default function AdminUserDetails() {
  const { userId } = useParams();
  return <AdminUserDetailsContent key={userId || "none"} userId={userId} />;
}

function AdminUserDetailsContent({ userId }) {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(() => Boolean(userId));
  const [error, setError] = useState(() => (userId ? "" : "Invalid user ID."));
  const [reloadKey, setReloadKey] = useState(0);
  const [failedAvatarUrl, setFailedAvatarUrl] = useState(null);

  const [bookingSearch, setBookingSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  useEffect(() => {
    if (!userId) return undefined;

    let ignore = false;

    const loadUserAndBookings = async () => {
      try {
        const [userRes, bookingsRes] = await Promise.all([
          adminFetch(`/admin/users/${userId}`, {}, navigate),
          adminFetch(`/admin/users/${userId}/bookings`, {}, navigate),
        ]);

        if (ignore) return;

        setUser(userRes.user || null);
        setBookings(Array.isArray(bookingsRes.bookings) ? bookingsRes.bookings : []);
        setError("");
      } catch (err) {
        if (!ignore) {
          const msg = err.message || "Failed to load user details.";
          setError(msg);
          toast.error(msg);
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    loadUserAndBookings();

    return () => {
      ignore = true;
    };
  }, [userId, navigate, reloadKey]);

  const totalBookings = bookings.length;
  const completedBookings = bookings.filter((b) => b.status === "Completed").length;
  const cancelledBookings = bookings.filter((b) => b.status === "Cancelled").length;
  const totalAmountSpent = bookings
    .filter(
      (b) =>
        b.status !== "Cancelled" &&
        b.paymentStatus !== "Failed" &&
        b.paymentStatus !== "Refunded"
    )
    .reduce((sum, b) => sum + Number(b.totalAmount || 0), 0);

  const filteredBookings = bookings.filter((booking) => {
    const matchesStatus =
      statusFilter === "All" || booking.status === statusFilter;

    const query = bookingSearch.trim().toLowerCase();
    if (!query) return matchesStatus;

    const paymentStatus = booking.paymentStatus || booking.payment?.status || "";
    const matchesSearch =
      String(booking._id || "").toLowerCase().includes(query) ||
      String(booking.bike?.name || "").toLowerCase().includes(query) ||
      String(booking.bike?.category || "").toLowerCase().includes(query) ||
      String(booking.pickupLocation || "").toLowerCase().includes(query) ||
      String(booking.status || "").toLowerCase().includes(query) ||
      String(paymentStatus).toLowerCase().includes(query);

    return matchesStatus && matchesSearch;
  });

  const profileImageSrc = user?.profileImage || user?.avatar || null;
  const showAvatar =
    Boolean(profileImageSrc) && failedAvatarUrl !== profileImageSrc;

  return (
    <div className="aud-layout">
      <AdminSidebar />

      <main className="aud-main">
        <div className="aud-topbar">
          <button
            type="button"
            className="aud-back-btn"
            onClick={() => navigate("/admin/users")}
          >
            ← Back to Users
          </button>
        </div>

        <AdminNavbar
          title={user ? `${user.fullName} — User Details` : "User Details"}
          subtitle="Inspect personal profile, account metadata, and full booking history."
        />

        {loading && (
          <div className="aud-state-card">
            <h2 className="aud-state-title">Loading user details...</h2>
            <p className="aud-state-text">
              Fetching profile details and booking history from MongoDB.
            </p>
          </div>
        )}

        {!loading && error && (
          <div className="aud-state-card">
            <h2 className="aud-state-title">Unable to Load User</h2>
            <p className="aud-state-text">{error}</p>
            <div className="aud-state-actions">
              <button
                type="button"
                className="aud-primary-btn"
                onClick={() => {
                  setLoading(true);
                  setError("");
                  setReloadKey((prev) => prev + 1);
                }}
              >
                Retry
              </button>
              <button
                type="button"
                className="aud-back-btn"
                onClick={() => navigate("/admin/users")}
              >
                ← Back to Users
              </button>
            </div>
          </div>
        )}

        {!loading && !error && !user && (
          <div className="aud-state-card">
            <h2 className="aud-state-title">User Not Found</h2>
            <p className="aud-state-text">
              No registered user matches this account ID.
            </p>
            <button
              type="button"
              className="aud-back-btn"
              onClick={() => navigate("/admin/users")}
            >
              ← Back to Users
            </button>
          </div>
        )}

        {!loading && !error && user && (
          <>
            {/* Personal & Account Information */}
            <div className="aud-profile-grid">
              {/* Personal Information */}
              <section className="aud-card">
                <div className="aud-card-header">
                  <div>
                    <h2 className="aud-card-title">Personal Information</h2>
                    <p className="aud-card-subtitle">
                      Registered rider identity and contact details.
                    </p>
                  </div>
                </div>

                <div className="aud-personal-hero">
                  {showAvatar ? (
                    <img
                      src={profileImageSrc}
                      alt={user.fullName}
                      referrerPolicy="no-referrer"
                      onError={() => setFailedAvatarUrl(profileImageSrc)}
                      className="aud-avatar-img"
                    />
                  ) : (
                    <div className="aud-avatar-initials">
                      {getInitials(user.fullName)}
                    </div>
                  )}

                  <div>
                    <h3 className="aud-hero-name">{user.fullName || "Unnamed User"}</h3>
                    <p className="aud-hero-email">{user.email || "Not provided"}</p>
                  </div>
                </div>

                <div className="aud-info-grid">
                  <div>
                    <span className="aud-label">Full Name</span>
                    <p className="aud-value">{user.fullName || "Not provided"}</p>
                  </div>

                  <div>
                    <span className="aud-label">Email Address</span>
                    <p className="aud-value">{user.email || "Not provided"}</p>
                  </div>

                  <div>
                    <span className="aud-label">Phone Number</span>
                    <p className="aud-value">{user.phone || "Not provided"}</p>
                  </div>

                  <div>
                    <span className="aud-label">Date of Birth</span>
                    <p className="aud-value">{formatDate(user.dob)}</p>
                  </div>

                  <div className="aud-info-item-full">
                    <span className="aud-label">Driving Licence Number</span>
                    <p className="aud-value">{user.drivingLicence || "Not provided"}</p>
                  </div>
                </div>
              </section>

              {/* Account Information */}
              <section className="aud-card">
                <div className="aud-card-header">
                  <div>
                    <h2 className="aud-card-title">Account Information</h2>
                    <p className="aud-card-subtitle">
                      Role, verification, authentication provider, and status.
                    </p>
                  </div>
                </div>

                <div className="aud-info-grid">
                  <div className="aud-info-item-full">
                    <span className="aud-label">User ID</span>
                    <p className="aud-value aud-mono">{user._id}</p>
                  </div>

                  <div>
                    <span className="aud-label">Account Role</span>
                    <span
                      className={
                        user.role === "admin"
                          ? "aud-badge aud-badge--orange"
                          : "aud-badge aud-badge--gray"
                      }
                    >
                      {user.role || "rider"}
                    </span>
                  </div>

                  <div>
                    <span className="aud-label">Verification Status</span>
                    <span
                      className={
                        user.isEmailVerified
                          ? "aud-badge aud-badge--green"
                          : "aud-badge aud-badge--orange"
                      }
                    >
                      {user.isEmailVerified ? "Verified" : "Unverified"}
                    </span>
                  </div>

                  <div>
                    <span className="aud-label">Authentication Provider</span>
                    <span
                      className={
                        user.googleId
                          ? "aud-badge aud-badge--blue"
                          : "aud-badge aud-badge--gray"
                      }
                    >
                      {user.googleId ? "Google" : "Email & Password"}
                    </span>
                  </div>

                  <div>
                    <span className="aud-label">Account Status</span>
                    <span
                      className={
                        user.isEmailVerified
                          ? "aud-badge aud-badge--green"
                          : "aud-badge aud-badge--orange"
                      }
                    >
                      {user.isEmailVerified ? "Active (Verified)" : "Pending Verification"}
                    </span>
                  </div>

                  <div className="aud-info-item-full">
                    <span className="aud-label">Registration Date</span>
                    <p className="aud-value">{formatDateTime(user.createdAt)}</p>
                  </div>
                </div>
              </section>
            </div>

            {/* Booking Summary Metrics */}
            <section className="aud-stats-grid">
              <div className="aud-stat-card">
                <p className="aud-stat-label">Total Bookings</p>
                <h2 className="aud-stat-value">{totalBookings}</h2>
              </div>

              <div className="aud-stat-card">
                <p className="aud-stat-label">Completed Bookings</p>
                <h2 className="aud-stat-value aud-stat-value--green">
                  {completedBookings}
                </h2>
              </div>

              <div className="aud-stat-card">
                <p className="aud-stat-label">Cancelled Bookings</p>
                <h2 className="aud-stat-value aud-stat-value--red">
                  {cancelledBookings}
                </h2>
              </div>

              <div className="aud-stat-card">
                <p className="aud-stat-label">Total Amount Spent</p>
                <h2 className="aud-stat-value aud-stat-value--accent">
                  ₹{totalAmountSpent.toLocaleString("en-IN")}
                </h2>
              </div>
            </section>

            {/* Booking History Section */}
            <section className="aud-card">
              <div className="aud-card-header">
                <div>
                  <h2 className="aud-card-title">Booking History</h2>
                  <p className="aud-card-subtitle">
                    Showing {filteredBookings.length} of {totalBookings} booking
                    {totalBookings === 1 ? "" : "s"} for {user.fullName}.
                  </p>
                </div>
              </div>

              <div className="aud-controls">
                <input
                  type="text"
                  value={bookingSearch}
                  onChange={(e) => setBookingSearch(e.target.value)}
                  placeholder="Search by booking ID, bike name, category, or status..."
                  className="aud-search-input"
                />

                <div className="aud-filter-group">
                  {BOOKING_STATUS_FILTERS.map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setStatusFilter(status)}
                      className={`aud-filter-btn ${
                        statusFilter === status ? "aud-filter-btn--active" : ""
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>

              {bookings.length === 0 ? (
                <div className="aud-empty-box">
                  This user has no bookings yet.
                </div>
              ) : filteredBookings.length === 0 ? (
                <div className="aud-empty-box">
                  No bookings match your search or selected status filter.
                </div>
              ) : (
                <div className="aud-table-wrap">
                  <table className="aud-table">
                    <thead>
                      <tr>
                        <th>Booking ID</th>
                        <th>Bike Name</th>
                        <th>Category</th>
                        <th>Pickup Date</th>
                        <th>Return Date</th>
                        <th>Days</th>
                        <th>Total Price</th>
                        <th>Payment Status</th>
                        <th>Booking Status</th>
                        <th>Created At</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredBookings.map((booking) => {
                        const paymentStatus =
                          booking.paymentStatus || booking.payment?.status || "Pending";

                        return (
                          <tr key={booking._id}>
                            <td className="aud-mono">{booking._id}</td>
                            <td>
                              <strong>{booking.bike?.name || "Removed Vehicle"}</strong>
                            </td>
                            <td>{booking.bike?.category || "—"}</td>
                            <td>{formatDate(booking.startDate)}</td>
                            <td>{formatDate(booking.endDate)}</td>
                            <td>
                              {booking.totalDays || 1}{" "}
                              {booking.totalDays === 1 ? "day" : "days"}
                            </td>
                            <td>
                              <strong>
                                ₹{Number(booking.totalAmount || 0).toLocaleString("en-IN")}
                              </strong>
                            </td>
                            <td>
                              <span className={getPaymentBadgeClass(paymentStatus)}>
                                {paymentStatus}
                              </span>
                            </td>
                            <td>
                              <span className={getBookingBadgeClass(booking.status)}>
                                {booking.status}
                              </span>
                            </td>
                            <td>{formatDateTime(booking.createdAt)}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}
