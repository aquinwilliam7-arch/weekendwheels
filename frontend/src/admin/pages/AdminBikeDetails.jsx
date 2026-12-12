import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import AdminSidebar from "../components/AdminSidebar";
import AdminNavbar from "../components/AdminNavbar";
import { adminFetch, API_BASE_URL, getAdminToken, parseJsonResponse } from "../adminApi";
import { useModal } from "../../context/modalContext";
import "./AdminBikeDetails.css";

const CATEGORIES = ["Cruiser", "Adventure", "Scooter", "Sports", "Electric"];
const BLOCK_REASONS = [
  "Bike maintenance",
  "Bike repair",
  "Personal use",
  "Other",
];
const PICKUP_LOCATIONS = ["Ernakulam", "Kakkanad", "Aluva", "Fort Kochi"];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const HISTORY_FILTERS = ["All", "Pending", "Confirmed", "Completed", "Cancelled"];

function toLocalDayKey(value) {
  if (!value) return "";
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value.trim())) {
    return value.trim();
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function addDaysToDayKey(dayKey, days) {
  const d = new Date(`${dayKey}T00:00:00`);
  if (Number.isNaN(d.getTime())) return "";
  d.setDate(d.getDate() + days);
  return toLocalDayKey(d);
}

function expandDayKeysInclusive(startDate, endDate) {
  const startKey = toLocalDayKey(startDate);
  const endKey = toLocalDayKey(endDate);
  if (!startKey || !endKey || endKey < startKey) return [];

  const keys = [];
  const cursor = new Date(`${startKey}T00:00:00`);
  const limit = new Date(`${endKey}T00:00:00`);
  let guard = 0;

  while (cursor <= limit && guard < 366) {
    keys.push(toLocalDayKey(cursor));
    cursor.setDate(cursor.getDate() + 1);
    guard += 1;
  }

  return keys;
}

function calcDaysBetween(startStr, endStr) {
  if (!startStr || !endStr) return 0;
  const s = new Date(`${startStr}T00:00:00`);
  const e = new Date(`${endStr}T00:00:00`);
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime()) || e <= s) {
    return 0;
  }
  return Math.max(1, Math.ceil((e.getTime() - s.getTime()) / (1000 * 60 * 60 * 24)));
}

function formatDate(dateValue, fallback = "Not provided") {
  const key = toLocalDayKey(dateValue);
  if (!key) return fallback;
  const date = new Date(`${key}T00:00:00`);
  if (Number.isNaN(date.getTime())) return fallback;
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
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

function getCustomerInfo(booking) {
  return {
    id: booking.user?._id || null,
    name:
      booking.user?.fullName ||
      booking.guestCustomer?.fullName ||
      "Walk-in Customer",
    email:
      booking.user?.email ||
      booking.guestCustomer?.email ||
      "Not provided",
    phone:
      booking.user?.phone ||
      booking.guestCustomer?.phone ||
      "Not provided",
    drivingLicence: booking.user?.drivingLicence || "Not provided",
  };
}

function getBookingBadgeClass(status) {
  switch (status) {
    case "Completed":
      return "abd-badge abd-badge--green";
    case "Confirmed":
      return "abd-badge abd-badge--blue";
    case "Cancelled":
      return "abd-badge abd-badge--red";
    default:
      return "abd-badge abd-badge--amber";
  }
}

function getPaymentBadgeClass(status) {
  switch (status) {
    case "Paid":
      return "abd-badge abd-badge--green";
    case "Failed":
      return "abd-badge abd-badge--red";
    case "Refunded":
      return "abd-badge abd-badge--blue";
    default:
      return "abd-badge abd-badge--amber";
  }
}

export default function AdminBikeDetails() {
  const { bikeId } = useParams();
  return <AdminBikeDetailsContent key={bikeId || "none"} bikeId={bikeId} />;
}

function AdminBikeDetailsContent({ bikeId }) {
  const navigate = useNavigate();
  const { showModal } = useModal();

  const [todayKey] = useState(() => toLocalDayKey(new Date()));
  const [bike, setBike] = useState(null);
  const [allBikes, setAllBikes] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [stats, setStats] = useState({
    totalBookings: 0,
    upcomingBookings: 0,
    completedBookings: 0,
  });
  const [bookings, setBookings] = useState([]);
  const [blocks, setBlocks] = useState([]);
  const [loading, setLoading] = useState(() => Boolean(bikeId));
  const [error, setError] = useState(() => (bikeId ? "" : "Invalid bike ID."));
  const [reloadKey, setReloadKey] = useState(0);

  const [currentMonth, setCurrentMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const [selectedDay, setSelectedDay] = useState(null);
  const [bookingModalData, setBookingModalData] = useState(null);
  const [loadingBookingModal, setLoadingBookingModal] = useState(false);

  const [historySearch, setHistorySearch] = useState("");
  const [historyFilter, setHistoryFilter] = useState("All");

  // Edit Bike Modal
  const [showEditModal, setShowEditModal] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);
  const [editForm, setEditForm] = useState({
    name: "",
    type: "",
    category: "Cruiser",
    price: "",
    image: "",
    description: "",
    featured: false,
    isAvailable: true,
  });

  // Block Dates Modal (Create or Edit)
  const [showBlockModal, setShowBlockModal] = useState(false);
  const [editingBlockId, setEditingBlockId] = useState(null);
  const [savingBlock, setSavingBlock] = useState(false);
  const [blockConflicts, setBlockConflicts] = useState([]);
  const [blockConflictMessage, setBlockConflictMessage] = useState("");
  const [blockForm, setBlockForm] = useState({
    bikeId: bikeId || "",
    startDate: todayKey,
    endDate: todayKey,
    reason: "Bike maintenance",
    notes: "",
  });

  // Manual Booking Modal
  const [showManualModal, setShowManualModal] = useState(false);
  const [savingManual, setSavingManual] = useState(false);
  const [manualForm, setManualForm] = useState({
    customerId: "",
    customerName: "",
    phone: "",
    email: "",
    bikeId: bikeId || "",
    startDate: todayKey,
    endDate: addDaysToDayKey(todayKey, 1),
    dailyPrice: "",
    totalAmount: "",
    paymentStatus: "Pending",
    paymentConfirmed: false,
    bookingStatus: "Confirmed",
    pickupLocation: "Ernakulam",
    adminNotes: "",
  });

  useEffect(() => {
    if (!bikeId) return undefined;

    let ignore = false;

    const loadAllData = async () => {
      try {
        const [bikeRes, bookingsRes, blocksRes, allBikesRes, customersRes] =
          await Promise.all([
            adminFetch(`/admin/bikes/${bikeId}`, {}, navigate),
            adminFetch(`/admin/bikes/${bikeId}/bookings`, {}, navigate),
            adminFetch(`/admin/bikes/${bikeId}/blocks`, {}, navigate),
            adminFetch("/admin/bikes", {}, navigate),
            adminFetch("/admin/customers", {}, navigate),
          ]);

        if (ignore) return;

        setBike(bikeRes.bike || null);
        setStats(
          bikeRes.stats || {
            totalBookings: 0,
            upcomingBookings: 0,
            completedBookings: 0,
          }
        );
        setBookings(Array.isArray(bookingsRes.bookings) ? bookingsRes.bookings : []);
        setBlocks(Array.isArray(blocksRes.blocks) ? blocksRes.blocks : []);
        setAllBikes(Array.isArray(allBikesRes.bikes) ? allBikesRes.bikes : []);
        setCustomers(
          Array.isArray(customersRes.customers) ? customersRes.customers : []
        );
        setError("");
      } catch (err) {
        if (!ignore) {
          const msg = err.message || "Failed to load bike calendar details.";
          setError(msg);
          toast.error(msg);
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    loadAllData();

    return () => {
      ignore = true;
    };
  }, [bikeId, navigate, reloadKey]);

  const refreshCalendarData = () => {
    setSelectedDay(null);
    setLoading(true);
    setReloadKey((prev) => prev + 1);
  };

  // Group non-cancelled bookings and admin date blocks per YYYY-MM-DD day
  const calendarDayMap = useMemo(() => {
    const map = new Map();

    const ensureEntry = (key) => {
      if (!map.has(key)) {
        map.set(key, { bookings: [], blocks: [] });
      }
      return map.get(key);
    };

    for (const block of blocks) {
      const keys = expandDayKeysInclusive(block.startDate, block.endDate);
      for (const key of keys) {
        ensureEntry(key).blocks.push(block);
      }
    }

    for (const booking of bookings) {
      const paymentStatus = booking.paymentStatus || booking.payment?.status || "Pending";
      if (
        booking.status === "Cancelled" ||
        paymentStatus === "Failed" ||
        paymentStatus === "Refunded"
      ) {
        continue;
      }

      const dayKeys = expandDayKeysInclusive(booking.startDate, booking.endDate);
      for (const key of dayKeys) {
        ensureEntry(key).bookings.push(booking);
      }
    }

    return map;
  }, [bookings, blocks]);

  const calendarCells = useMemo(() => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const firstWeekday = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells = [];

    for (let i = 0; i < firstWeekday; i += 1) {
      cells.push({ type: "empty", key: `empty-start-${i}` });
    }

    for (let day = 1; day <= daysInMonth; day += 1) {
      const dayKey = `${year}-${String(month + 1).padStart(2, "0")}-${String(
        day
      ).padStart(2, "0")}`;
      const entry = calendarDayMap.get(dayKey) || { bookings: [], blocks: [] };
      const dayBookings = entry.bookings;
      const dayBlocks = entry.blocks;

      const confirmedOnline = dayBookings.filter(
        (b) => b.status === "Confirmed" && b.bookingType !== "manual"
      );
      const activeManual = dayBookings.filter(
        (b) =>
          b.bookingType === "manual" &&
          (b.status === "Confirmed" || b.status === "Pending")
      );
      const pendingOnline = dayBookings.filter(
        (b) => b.status === "Pending" && b.bookingType !== "manual"
      );
      const completedBookings = dayBookings.filter(
        (b) => b.status === "Completed"
      );

      let state = "available";
      if (dayBlocks.length > 0) {
        state = "blocked";
      } else if (activeManual.length > 0 && confirmedOnline.length === 0) {
        state = "manual";
      } else if (confirmedOnline.length > 0 || activeManual.length > 0) {
        state = "booked";
      } else if (pendingOnline.length > 0) {
        state = "partial";
      } else if (completedBookings.length > 0) {
        state = "completed";
      }

      cells.push({
        type: "day",
        key: dayKey,
        day,
        dayKey,
        isToday: dayKey === todayKey,
        bookings: dayBookings,
        blocks: dayBlocks,
        state,
      });
    }

    const remainder = cells.length % 7;
    if (remainder !== 0) {
      for (let i = 0; i < 7 - remainder; i += 1) {
        cells.push({ type: "empty", key: `empty-end-${i}` });
      }
    }

    return cells;
  }, [currentMonth, calendarDayMap, todayKey]);

  const handleOpenEditModal = () => {
    if (!bike) return;
    setEditForm({
      name: bike.name || "",
      type: bike.type || "",
      category: bike.category || "Cruiser",
      price: String(bike.price ?? ""),
      image: bike.image || "",
      description: bike.description || "",
      featured: Boolean(bike.featured),
      isAvailable: bike.isAvailable !== false,
    });
    setShowEditModal(true);
  };

  const handleSaveBikeEdit = async (e) => {
    e.preventDefault();
    if (!bike || savingEdit) return;

    try {
      setSavingEdit(true);
      const payload = {
        name: editForm.name.trim(),
        type: editForm.type.trim(),
        category: editForm.category,
        price: Number(editForm.price),
        image: editForm.image.trim(),
        description: editForm.description.trim(),
        featured: editForm.featured,
        isAvailable: editForm.isAvailable,
      };
      const data = await adminFetch(
        `/bikes/${bike._id}`,
        { method: "PUT", body: JSON.stringify(payload) },
        navigate
      );
      setBike(data.bike);
      setShowEditModal(false);
      toast.success("Vehicle details updated.");
    } catch (err) {
      toast.error(err.message || "Failed to update vehicle.");
    } finally {
      setSavingEdit(false);
    }
  };

  // --- BLOCK DATES HANDLERS ---
  const openCreateBlockModal = (presetDate = todayKey) => {
    setEditingBlockId(null);
    setBlockConflicts([]);
    setBlockConflictMessage("");
    setBlockForm({
      bikeId: bike?._id || bikeId || "",
      startDate: presetDate,
      endDate: presetDate,
      reason: "Bike maintenance",
      notes: "",
    });
    setShowBlockModal(true);
  };

  const openEditBlockModal = (block) => {
    setEditingBlockId(block._id);
    setBlockConflicts([]);
    setBlockConflictMessage("");
    setBlockForm({
      bikeId: block.bike?._id || bike?._id || bikeId || "",
      startDate: toLocalDayKey(block.startDate),
      endDate: toLocalDayKey(block.endDate),
      reason: block.reason || "Bike maintenance",
      notes: block.notes || "",
    });
    setShowBlockModal(true);
  };

  const submitBlockDates = async (resolveConflict = "") => {
    if (savingBlock) return;
    if (!blockForm.bikeId || !blockForm.startDate || !blockForm.endDate) {
      toast.warning("Select bike, start date, and end date.");
      return;
    }

    const token = getAdminToken();
    if (!token) {
      navigate("/admin/login", { replace: true });
      return;
    }

    try {
      setSavingBlock(true);
      setBlockConflicts([]);
      setBlockConflictMessage("");

      const url = editingBlockId
        ? `${API_BASE_URL}/admin/blocks/${editingBlockId}`
        : `${API_BASE_URL}/admin/bikes/${blockForm.bikeId}/blocks`;
      const method = editingBlockId ? "PATCH" : "POST";

      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          startDate: blockForm.startDate,
          endDate: blockForm.endDate,
          reason: blockForm.reason,
          notes: blockForm.notes,
          resolveConflict,
        }),
      });

      const data = await parseJsonResponse(response);

      if (response.status === 409 && data.code === "ACTIVE_BOOKINGS_CONFLICT") {
        setBlockConflicts(data.conflictingBookings || []);
        setBlockConflictMessage(data.message);
        toast.warning(data.message);
        return;
      }

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Failed to save blocked dates.");
      }

      toast.success(data.message || "Dates blocked successfully.");
      setShowBlockModal(false);
      refreshCalendarData();
    } catch (err) {
      toast.error(err.message || "Failed to save blocked dates.");
    } finally {
      setSavingBlock(false);
    }
  };

  const handleUnblockDates = (block) => {
    showModal({
      title: "Unblock Dates",
      message: `Remove the ${block.reason} block from ${formatDate(
        block.startDate
      )} to ${formatDate(block.endDate)}?`,
      type: "warning",
      showCancel: true,
      confirmText: "Unblock Dates",
      cancelText: "Keep Block",
      onConfirm: async () => {
        try {
          await adminFetch(
            `/admin/blocks/${block._id}`,
            { method: "DELETE" },
            navigate
          );
          toast.success("Dates unblocked successfully.");
          refreshCalendarData();
        } catch (err) {
          toast.error(err.message || "Failed to unblock dates.");
        }
      },
    });
  };

  // --- MANUAL BOOKING HANDLERS ---
  const openCreateManualModal = () => {
    const startStr = todayKey;
    const endStr = addDaysToDayKey(todayKey, 1);
    const rate = bike?.price ? String(bike.price) : "1000";
    setManualForm({
      customerId: "",
      customerName: "",
      phone: "",
      email: "",
      bikeId: bike?._id || bikeId || "",
      startDate: startStr,
      endDate: endStr,
      dailyPrice: rate,
      totalAmount: rate,
      paymentStatus: "Pending",
      paymentConfirmed: false,
      bookingStatus: "Confirmed",
      pickupLocation: "Ernakulam",
      adminNotes: "",
    });
    setShowManualModal(true);
  };

  const handleSelectExistingCustomer = (customerId) => {
    if (!customerId) {
      setManualForm((prev) => ({
        ...prev,
        customerId: "",
      }));
      return;
    }

    const match = customers.find((c) => c._id === customerId);
    if (match) {
      setManualForm((prev) => ({
        ...prev,
        customerId: match._id,
        customerName: match.fullName || "",
        phone: match.phone || "",
        email: match.email || "",
      }));
    }
  };

  const recalcManualTotal = (nextBikeId, startDate, endDate, nextDailyPrice) => {
    const selectedBikeObj =
      allBikes.find((b) => b._id === nextBikeId) || bike;
    const rate =
      nextDailyPrice !== undefined
        ? Number(nextDailyPrice)
        : Number(selectedBikeObj?.price || 0);
    const days = calcDaysBetween(startDate, endDate);
    if (days > 0 && Number.isFinite(rate)) {
      return String(Math.round(rate * days));
    }
    return "";
  };

  const handleSubmitManualBooking = async (e) => {
    e.preventDefault();
    if (savingManual) return;

    if (!manualForm.customerName.trim() || !manualForm.phone.trim()) {
      toast.warning("Customer name and phone number are required.");
      return;
    }

    if (calcDaysBetween(manualForm.startDate, manualForm.endDate) <= 0) {
      toast.warning("Return date must be after pickup date.");
      return;
    }

    if (manualForm.paymentStatus === "Paid" && !manualForm.paymentConfirmed) {
      toast.warning(
        "Confirm that payment was actually received before marking Paid."
      );
      return;
    }

    try {
      setSavingManual(true);
      const data = await adminFetch(
        "/admin/manual-bookings",
        {
          method: "POST",
          body: JSON.stringify({
            ...manualForm,
            dailyPrice: Number(manualForm.dailyPrice || 0),
            totalAmount: Number(manualForm.totalAmount || 0),
          }),
        },
        navigate
      );

      toast.success(data.message || "Manual booking created successfully.");
      setShowManualModal(false);

      if (manualForm.bikeId && manualForm.bikeId !== bikeId) {
        navigate(`/admin/bikes/${manualForm.bikeId}`);
      } else {
        refreshCalendarData();
      }
    } catch (err) {
      toast.error(err.message || "Failed to create manual booking.");
    } finally {
      setSavingManual(false);
    }
  };

  const handleViewBookingDetails = async (bookingId) => {
    try {
      setLoadingBookingModal(true);
      const data = await adminFetch(`/admin/bookings/${bookingId}`, {}, navigate);
      setBookingModalData(data.booking || null);
    } catch (err) {
      toast.error(err.message || "Failed to load booking details.");
    } finally {
      setLoadingBookingModal(false);
    }
  };

  const filteredHistory = bookings.filter((booking) => {
    const matchesStatus =
      historyFilter === "All" || booking.status === historyFilter;
    const q = historySearch.trim().toLowerCase();
    if (!q) return matchesStatus;

    const cust = getCustomerInfo(booking);
    const matchesSearch =
      String(booking._id || "").toLowerCase().includes(q) ||
      cust.name.toLowerCase().includes(q) ||
      cust.email.toLowerCase().includes(q) ||
      cust.phone.toLowerCase().includes(q) ||
      String(booking.bookingType || "online").toLowerCase().includes(q) ||
      String(booking.pickupLocation || "").toLowerCase().includes(q);

    return matchesStatus && matchesSearch;
  });

  const monthLabel = currentMonth.toLocaleString("en-IN", {
    month: "long",
    year: "numeric",
  });

  const manualBookingCount = bookings.filter(
    (b) => b.bookingType === "manual"
  ).length;

  return (
    <div className="abd-layout">
      <AdminSidebar />

      <main className="abd-main">
        <div className="abd-topbar">
          <div className="abd-topbar-actions">
            <button
              type="button"
              className="abd-btn"
              onClick={() => navigate("/admin/bikes")}
            >
              ← Back to Vehicles
            </button>

            {allBikes.length > 0 && (
              <select
                aria-label="Select vehicle calendar"
                value={bikeId}
                onChange={(e) => navigate(`/admin/bikes/${e.target.value}`)}
                className="abd-bike-picker"
              >
                {allBikes.map((b) => (
                  <option key={b._id} value={b._id}>
                    {b.name} ({b.category})
                  </option>
                ))}
              </select>
            )}
          </div>

          {!loading && bike && (
            <div className="abd-topbar-actions">
              <button
                type="button"
                className="abd-btn"
                onClick={refreshCalendarData}
              >
                ↻ Refresh
              </button>
              <button
                type="button"
                className="abd-btn abd-btn--danger"
                onClick={() => openCreateBlockModal(todayKey)}
              >
                Block Dates
              </button>
              <button
                type="button"
                className="abd-btn abd-btn--purple"
                onClick={openCreateManualModal}
              >
                Create Manual Booking
              </button>
              <button
                type="button"
                className="abd-btn abd-btn--primary"
                onClick={handleOpenEditModal}
              >
                Edit Bike
              </button>
            </div>
          )}
        </div>

        <AdminNavbar
          title={bike ? bike.name : "Bike Details"}
          subtitle="Inspect vehicle specifications, dynamic availability calendar, manual bookings, and blocked dates."
        />

        {loading && (
          <div className="abd-state-card">
            <h2 className="abd-state-title">Loading vehicle & calendar...</h2>
            <p className="abd-state-text">
              Fetching bike details, bookings, and availability blocks from MongoDB.
            </p>
          </div>
        )}

        {!loading && error && (
          <div className="abd-state-card">
            <h2 className="abd-state-title">Unable to Load Vehicle</h2>
            <p className="abd-state-text">{error}</p>
            <div className="abd-topbar-actions" style={{ justifyContent: "center" }}>
              <button
                type="button"
                className="abd-btn abd-btn--primary"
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
                className="abd-btn"
                onClick={() => navigate("/admin/bikes")}
              >
                ← Back to Vehicles
              </button>
            </div>
          </div>
        )}

        {!loading && !error && !bike && (
          <div className="abd-state-card">
            <h2 className="abd-state-title">Vehicle Not Found</h2>
            <p className="abd-state-text">No vehicle matches this MongoDB ID.</p>
            <button
              type="button"
              className="abd-btn"
              onClick={() => navigate("/admin/bikes")}
            >
              ← Back to Vehicles
            </button>
          </div>
        )}

        {!loading && !error && bike && (
          <>
            {/* Bike Details Card */}
            <section className="abd-card">
              <div className="abd-overview">
                <div className="abd-bike-img-wrap">
                  <img
                    src={bike.image}
                    alt={bike.name}
                    className="abd-bike-img"
                  />
                </div>

                <div>
                  <div className="abd-bike-title-row">
                    <h2 className="abd-bike-name">{bike.name}</h2>
                    <div className="abd-bike-badges">
                      <span
                        className={
                          bike.isAvailable !== false
                            ? "abd-badge abd-badge--green"
                            : "abd-badge abd-badge--red"
                        }
                      >
                        {bike.isAvailable !== false ? "Available" : "Unavailable"}
                      </span>
                      <span
                        className={
                          bike.featured
                            ? "abd-badge abd-badge--orange"
                            : "abd-badge abd-badge--gray"
                        }
                      >
                        {bike.featured ? "Featured" : "Standard"}
                      </span>
                    </div>
                  </div>

                  <p className="abd-bike-price">
                    ₹{Number(bike.price || 0).toLocaleString("en-IN")}{" "}
                    <span>/ day</span>
                  </p>

                  <p className="abd-bike-desc">
                    {bike.description || "No description provided for this vehicle."}
                  </p>

                  <div className="abd-meta-grid">
                    <div className="abd-meta-item">
                      <span className="abd-meta-label">Category</span>
                      <p className="abd-meta-value">{bike.category || "—"}</p>
                    </div>
                    <div className="abd-meta-item">
                      <span className="abd-meta-label">Engine / Subtype</span>
                      <p className="abd-meta-value">{bike.type || "—"}</p>
                    </div>
                    <div className="abd-meta-item">
                      <span className="abd-meta-label">Vehicle ID</span>
                      <p className="abd-meta-value abd-mono">{bike._id}</p>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Booking & Block Metrics */}
            <section className="abd-stats-grid">
              <div className="abd-stat-card">
                <p className="abd-stat-label">Total Bookings</p>
                <h2 className="abd-stat-value">
                  {stats.totalBookings}{" "}
                  <span style={{ fontSize: "12px", color: "#6d28d9" }}>
                    ({manualBookingCount} manual)
                  </span>
                </h2>
              </div>

              <div className="abd-stat-card">
                <p className="abd-stat-label">Upcoming / Active</p>
                <h2 className="abd-stat-value abd-stat-value--accent">
                  {stats.upcomingBookings}
                </h2>
              </div>

              <div className="abd-stat-card">
                <p className="abd-stat-label">Completed Bookings</p>
                <h2 className="abd-stat-value abd-stat-value--green">
                  {stats.completedBookings}
                </h2>
              </div>

              <div className="abd-stat-card">
                <p className="abd-stat-label">Active Date Blocks</p>
                <h2 className="abd-stat-value abd-stat-value--red">
                  {blocks.length}
                </h2>
              </div>
            </section>

            {/* Dynamic Monthly Booking Calendar */}
            <section className="abd-card">
              <div className="abd-calendar-header">
                <div>
                  <h2 className="abd-calendar-title">{monthLabel}</h2>
                  <p className="abd-calendar-subtitle">
                    Click any booked or blocked date to inspect full booking or block details.
                  </p>
                </div>

                <div className="abd-calendar-nav">
                  <button
                    type="button"
                    className="abd-btn abd-btn--sm"
                    onClick={() =>
                      setCurrentMonth(
                        (prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1)
                      )
                    }
                  >
                    ‹ Prev
                  </button>
                  <button
                    type="button"
                    className="abd-btn abd-btn--sm"
                    onClick={() => {
                      const now = new Date();
                      setCurrentMonth(new Date(now.getFullYear(), now.getMonth(), 1));
                    }}
                  >
                    Today
                  </button>
                  <button
                    type="button"
                    className="abd-btn abd-btn--sm"
                    onClick={() =>
                      setCurrentMonth(
                        (prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1)
                      )
                    }
                  >
                    Next ›
                  </button>
                </div>
              </div>

              <div className="abd-legend">
                <span className="abd-legend-item">
                  <span className="abd-legend-dot abd-legend-dot--available" />
                  Available
                </span>
                <span className="abd-legend-item">
                  <span className="abd-legend-dot abd-legend-dot--booked" />
                  Online Booking
                </span>
                <span className="abd-legend-item">
                  <span className="abd-legend-dot abd-legend-dot--manual" />
                  Manual Admin Booking
                </span>
                <span className="abd-legend-item">
                  <span className="abd-legend-dot abd-legend-dot--blocked" />
                  Admin Blocked
                </span>
                <span className="abd-legend-item">
                  <span className="abd-legend-dot abd-legend-dot--partial" />
                  Pending
                </span>
                <span className="abd-legend-item">
                  <span className="abd-legend-dot abd-legend-dot--completed" />
                  Completed History
                </span>
              </div>

              <div className="abd-weekdays">
                {WEEKDAYS.map((dayName) => (
                  <div key={dayName} className="abd-weekday">
                    {dayName}
                  </div>
                ))}
              </div>

              <div className="abd-days-grid">
                {calendarCells.map((cell) => {
                  if (cell.type === "empty") {
                    return (
                      <div key={cell.key} className="abd-day-cell abd-day-cell--empty" />
                    );
                  }

                  const hasItems = cell.bookings.length > 0 || cell.blocks.length > 0;
                  const totalEntries = cell.bookings.length + cell.blocks.length;
                  const firstBlock = cell.blocks[0];
                  const firstBooking = cell.bookings[0];
                  const firstClient = firstBooking
                    ? getCustomerInfo(firstBooking).name
                    : "";

                  return (
                    <button
                      key={cell.key}
                      type="button"
                      disabled={!hasItems}
                      onClick={() => {
                        if (hasItems) {
                          setSelectedDay({
                            dayKey: cell.dayKey,
                            bookings: cell.bookings,
                            blocks: cell.blocks,
                          });
                        }
                      }}
                      className={`abd-day-cell abd-day-cell--${cell.state} ${
                        cell.isToday ? "abd-day-cell--today" : ""
                      }`}
                    >
                      <div className="abd-day-top">
                        <span className="abd-day-num">{cell.day}</span>
                        <span
                          className={`abd-day-status-pill abd-day-status-pill--${cell.state}`}
                        >
                          {cell.state === "blocked"
                            ? "Blocked"
                            : cell.state === "manual"
                            ? "Manual"
                            : cell.state === "booked"
                            ? "Online"
                            : cell.state === "partial"
                            ? "Pending"
                            : cell.state === "completed"
                            ? "Done"
                            : "Free"}
                        </span>
                      </div>

                      {firstBlock ? (
                        <div>
                          <p className="abd-day-reason" title={firstBlock.reason}>
                            {firstBlock.reason}
                          </p>
                          {totalEntries > 1 && (
                            <p className="abd-day-more">+{totalEntries - 1} more</p>
                          )}
                        </div>
                      ) : firstBooking ? (
                        <div>
                          <p className="abd-day-client" title={firstClient}>
                            {firstClient}
                          </p>
                          {totalEntries > 1 && (
                            <p className="abd-day-more">+{totalEntries - 1} more</p>
                          )}
                        </div>
                      ) : (
                        <p className="abd-day-free-text">Available</p>
                      )}
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Admin Blocked Dates List */}
            <section className="abd-card">
              <div className="abd-calendar-header">
                <div>
                  <h2 className="abd-calendar-title">Blocked Dates</h2>
                  <p className="abd-calendar-subtitle">
                    Admin maintenance, repair, or personal-use date blocks for {bike.name}.
                  </p>
                </div>

                <button
                  type="button"
                  className="abd-btn abd-btn--danger abd-btn--sm"
                  onClick={() => openCreateBlockModal(todayKey)}
                >
                  + Block Dates
                </button>
              </div>

              {blocks.length === 0 ? (
                <div className="abd-empty-box">
                  No date blocks configured for this vehicle.
                </div>
              ) : (
                <div className="abd-table-wrap">
                  <table className="abd-table">
                    <thead>
                      <tr>
                        <th>Date Range</th>
                        <th>Reason</th>
                        <th>Admin Notes</th>
                        <th>Created By</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {blocks.map((block) => (
                        <tr key={block._id}>
                          <td>
                            <strong>
                              {formatDate(block.startDate)} → {formatDate(block.endDate)}
                            </strong>
                          </td>
                          <td>
                            <span className="abd-badge abd-badge--red">
                              {block.reason}
                            </span>
                          </td>
                          <td>{block.notes || "—"}</td>
                          <td>
                            {block.createdBy?.fullName ||
                              block.createdBy?.email ||
                              "Admin"}
                          </td>
                          <td>
                            <div style={{ display: "flex", gap: "8px" }}>
                              <button
                                type="button"
                                className="abd-btn abd-btn--sm"
                                onClick={() => openEditBlockModal(block)}
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                className="abd-btn abd-btn--danger abd-btn--sm"
                                onClick={() => handleUnblockDates(block)}
                              >
                                Unblock
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {/* All Bookings Table for this Bike */}
            <section className="abd-card">
              <div className="abd-calendar-header">
                <div>
                  <h2 className="abd-calendar-title">Bike Booking History</h2>
                  <p className="abd-calendar-subtitle">
                    Both customer online bookings and manual admin bookings in MongoDB for{" "}
                    {bike.name}.
                  </p>
                </div>
              </div>

              <div className="abd-controls">
                <input
                  type="text"
                  value={historySearch}
                  onChange={(e) => setHistorySearch(e.target.value)}
                  placeholder="Search by booking ID, customer name, phone, email, or type..."
                  className="abd-search-input"
                />

                <div className="abd-filter-group">
                  {HISTORY_FILTERS.map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setHistoryFilter(status)}
                      className={`abd-filter-btn ${
                        historyFilter === status ? "abd-filter-btn--active" : ""
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>

              {bookings.length === 0 ? (
                <div className="abd-empty-box">
                  No bookings recorded for this bike yet.
                </div>
              ) : filteredHistory.length === 0 ? (
                <div className="abd-empty-box">
                  No bookings match your search or status filter.
                </div>
              ) : (
                <div className="abd-table-wrap">
                  <table className="abd-table">
                    <thead>
                      <tr>
                        <th>Booking ID</th>
                        <th>Type</th>
                        <th>Customer</th>
                        <th>Dates</th>
                        <th>Days</th>
                        <th>Amount</th>
                        <th>Payment</th>
                        <th>Status</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredHistory.map((booking) => {
                        const paymentStatus =
                          booking.paymentStatus || booking.payment?.status || "Pending";
                        const cust = getCustomerInfo(booking);
                        const isManual = booking.bookingType === "manual";

                        return (
                          <tr key={booking._id}>
                            <td className="abd-mono">{booking._id}</td>
                            <td>
                              <span
                                className={
                                  isManual
                                    ? "abd-badge abd-badge--purple"
                                    : "abd-badge abd-badge--orange"
                                }
                              >
                                {isManual ? "Manual" : "Online"}
                              </span>
                            </td>
                            <td>
                              <div>
                                <strong>{cust.name}</strong>
                              </div>
                              <div style={{ fontSize: "11px", color: "#6b7280" }}>
                                {cust.phone}
                              </div>
                            </td>
                            <td>
                              {formatDate(booking.startDate)} →{" "}
                              {formatDate(booking.endDate)}
                            </td>
                            <td>{booking.totalDays || 1} day(s)</td>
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
                            <td>
                              <button
                                type="button"
                                className="abd-btn abd-btn--sm"
                                disabled={loadingBookingModal}
                                onClick={() => handleViewBookingDetails(booking._id)}
                              >
                                View Details
                              </button>
                            </td>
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

      {/* Date Bookings & Blocks Popup */}
      {selectedDay && (
        <div
          className="abd-modal-backdrop"
          onClick={() => setSelectedDay(null)}
        >
          <div className="abd-modal" onClick={(e) => e.stopPropagation()}>
            <div className="abd-modal-header">
              <div>
                <h2 className="abd-modal-title">
                  Schedule on {formatDate(selectedDay.dayKey)}
                </h2>
                <p className="abd-modal-subtitle">
                  {selectedDay.blocks.length} block(s) and {selectedDay.bookings.length}{" "}
                  booking(s) for {bike?.name}
                </p>
              </div>
              <button
                type="button"
                className="abd-modal-close"
                onClick={() => setSelectedDay(null)}
                aria-label="Close popup"
              >
                ✕
              </button>
            </div>

            {selectedDay.blocks.map((block) => (
              <div key={block._id} className="abd-date-block-card">
                <div className="abd-date-booking-top">
                  <div>
                    <strong style={{ fontSize: "15px", color: "#991b1b" }}>
                      Blocked: {block.reason}
                    </strong>
                    <div className="abd-mono">Block ID: {block._id}</div>
                  </div>
                  <span className="abd-badge abd-badge--red">Admin Blocked</span>
                </div>

                <div className="abd-detail-grid">
                  <div>
                    <span className="abd-meta-label">Bike</span>
                    <p className="abd-meta-value">
                      {block.bike?.name || bike?.name || "—"}
                    </p>
                  </div>
                  <div>
                    <span className="abd-meta-label">Created By Admin</span>
                    <p className="abd-meta-value">
                      {block.createdBy?.fullName || block.createdBy?.email || "Admin"}
                    </p>
                  </div>
                  <div>
                    <span className="abd-meta-label">Start Date</span>
                    <p className="abd-meta-value">{formatDate(block.startDate)}</p>
                  </div>
                  <div>
                    <span className="abd-meta-label">End Date</span>
                    <p className="abd-meta-value">{formatDate(block.endDate)}</p>
                  </div>
                  <div className="abd-form-full">
                    <span className="abd-meta-label">Blocking Reason</span>
                    <p className="abd-meta-value">{block.reason}</p>
                  </div>
                  <div className="abd-form-full">
                    <span className="abd-meta-label">Admin Notes</span>
                    <p className="abd-meta-value">{block.notes || "No notes"}</p>
                  </div>
                </div>

                <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px" }}>
                  <button
                    type="button"
                    className="abd-btn abd-btn--sm"
                    onClick={() => {
                      setSelectedDay(null);
                      openEditBlockModal(block);
                    }}
                  >
                    Edit Block
                  </button>
                  <button
                    type="button"
                    className="abd-btn abd-btn--danger abd-btn--sm"
                    onClick={() => handleUnblockDates(block)}
                  >
                    Unblock Dates
                  </button>
                </div>
              </div>
            ))}

            {selectedDay.bookings.map((booking) => {
              const paymentStatus =
                booking.paymentStatus || booking.payment?.status || "Pending";
              const cust = getCustomerInfo(booking);
              const isManual = booking.bookingType === "manual";

              return (
                <div key={booking._id} className="abd-date-booking-card">
                  <div className="abd-date-booking-top">
                    <div>
                      <strong style={{ fontSize: "15px", color: "#172033" }}>
                        {cust.name}
                      </strong>
                      <div className="abd-mono">Booking ID: {booking._id}</div>
                    </div>

                    <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                      <span
                        className={
                          isManual
                            ? "abd-badge abd-badge--purple"
                            : "abd-badge abd-badge--orange"
                        }
                      >
                        {isManual ? "Manual Booking" : "Online Booking"}
                      </span>
                      <span className={getPaymentBadgeClass(paymentStatus)}>
                        {paymentStatus}
                      </span>
                      <span className={getBookingBadgeClass(booking.status)}>
                        {booking.status}
                      </span>
                    </div>
                  </div>

                  <div className="abd-detail-grid">
                    <div>
                      <span className="abd-meta-label">Customer Name</span>
                      <p className="abd-meta-value">{cust.name}</p>
                    </div>
                    <div>
                      <span className="abd-meta-label">Phone</span>
                      <p className="abd-meta-value">{cust.phone}</p>
                    </div>
                    <div>
                      <span className="abd-meta-label">Email</span>
                      <p className="abd-meta-value">{cust.email}</p>
                    </div>
                    <div>
                      <span className="abd-meta-label">Bike</span>
                      <p className="abd-meta-value">
                        {booking.bike?.name || bike?.name || "—"}
                      </p>
                    </div>
                    <div>
                      <span className="abd-meta-label">Pickup Date</span>
                      <p className="abd-meta-value">{formatDate(booking.startDate)}</p>
                    </div>
                    <div>
                      <span className="abd-meta-label">Return Date</span>
                      <p className="abd-meta-value">{formatDate(booking.endDate)}</p>
                    </div>
                    <div>
                      <span className="abd-meta-label">Total Rental Days</span>
                      <p className="abd-meta-value">
                        {booking.totalDays || 1} day(s)
                      </p>
                    </div>
                    <div>
                      <span className="abd-meta-label">Total Amount</span>
                      <p className="abd-meta-value">
                        ₹{Number(booking.totalAmount || 0).toLocaleString("en-IN")}
                      </p>
                    </div>
                    {isManual && booking.adminNotes && (
                      <div className="abd-form-full">
                        <span className="abd-meta-label">Admin Notes</span>
                        <p className="abd-meta-value">{booking.adminNotes}</p>
                      </div>
                    )}
                  </div>

                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: "10px",
                      flexWrap: "wrap",
                    }}
                  >
                    {cust.id ? (
                      <Link
                        to={`/admin/users/${cust.id}`}
                        className="abd-link"
                        style={{ fontSize: "12px" }}
                      >
                        View Customer Account →
                      </Link>
                    ) : (
                      <span style={{ fontSize: "11px", color: "#6b7280" }}>
                        Walk-in / Guest Booking
                      </span>
                    )}

                    <button
                      type="button"
                      className="abd-btn abd-btn--primary abd-btn--sm"
                      disabled={loadingBookingModal}
                      onClick={() => handleViewBookingDetails(booking._id)}
                    >
                      {loadingBookingModal ? "Loading..." : "View Booking Details"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Full Single Booking Details Modal */}
      {bookingModalData && (
        <div
          className="abd-modal-backdrop"
          onClick={() => setBookingModalData(null)}
        >
          <div className="abd-modal" onClick={(e) => e.stopPropagation()}>
            <div className="abd-modal-header">
              <div>
                <h2 className="abd-modal-title">Full Booking Details</h2>
                <p className="abd-modal-subtitle abd-mono">
                  ID: {bookingModalData._id} ·{" "}
                  {bookingModalData.bookingType === "manual" ? "Manual" : "Online"}
                </p>
              </div>
              <button
                type="button"
                className="abd-modal-close"
                onClick={() => setBookingModalData(null)}
                aria-label="Close booking details"
              >
                ✕
              </button>
            </div>

            {(() => {
              const cust = getCustomerInfo(bookingModalData);
              const isManual = bookingModalData.bookingType === "manual";
              const paymentStatus =
                bookingModalData.paymentStatus ||
                bookingModalData.payment?.status ||
                "Pending";

              return (
                <>
                  <div className="abd-detail-grid">
                    <div>
                      <span className="abd-meta-label">Customer Name</span>
                      <p className="abd-meta-value">{cust.name}</p>
                    </div>
                    <div>
                      <span className="abd-meta-label">Phone Number</span>
                      <p className="abd-meta-value">{cust.phone}</p>
                    </div>
                    <div>
                      <span className="abd-meta-label">Email Address</span>
                      <p className="abd-meta-value">{cust.email}</p>
                    </div>
                    <div>
                      <span className="abd-meta-label">Booking Type</span>
                      <span
                        className={
                          isManual
                            ? "abd-badge abd-badge--purple"
                            : "abd-badge abd-badge--orange"
                        }
                      >
                        {isManual ? "Manual (Admin)" : "Online"}
                      </span>
                    </div>
                    <div>
                      <span className="abd-meta-label">Bike</span>
                      <p className="abd-meta-value">
                        {bookingModalData.bike?.name || bike?.name} (
                        {bookingModalData.bike?.category || bike?.category})
                      </p>
                    </div>
                    <div>
                      <span className="abd-meta-label">Pickup Hub</span>
                      <p className="abd-meta-value">
                        {bookingModalData.pickupLocation || "Ernakulam"}
                      </p>
                    </div>
                    <div>
                      <span className="abd-meta-label">Pickup Date</span>
                      <p className="abd-meta-value">
                        {formatDate(bookingModalData.startDate)}
                      </p>
                    </div>
                    <div>
                      <span className="abd-meta-label">Return Date</span>
                      <p className="abd-meta-value">
                        {formatDate(bookingModalData.endDate)}
                      </p>
                    </div>
                    <div>
                      <span className="abd-meta-label">Total Rental Days</span>
                      <p className="abd-meta-value">
                        {bookingModalData.totalDays || 1} day(s)
                      </p>
                    </div>
                    <div>
                      <span className="abd-meta-label">Total Amount</span>
                      <p className="abd-meta-value">
                        ₹{Number(bookingModalData.totalAmount || 0).toLocaleString("en-IN")}
                      </p>
                    </div>
                    <div>
                      <span className="abd-meta-label">Booking Status</span>
                      <span className={getBookingBadgeClass(bookingModalData.status)}>
                        {bookingModalData.status}
                      </span>
                    </div>
                    <div>
                      <span className="abd-meta-label">Payment Status</span>
                      <span className={getPaymentBadgeClass(paymentStatus)}>
                        {paymentStatus}
                      </span>
                    </div>
                    {isManual && (
                      <>
                        <div>
                          <span className="abd-meta-label">Created By Admin</span>
                          <p className="abd-meta-value">
                            {bookingModalData.createdByAdmin?.fullName ||
                              bookingModalData.createdByAdmin?.email ||
                              "Admin"}
                          </p>
                        </div>
                        <div>
                          <span className="abd-meta-label">Admin Notes</span>
                          <p className="abd-meta-value">
                            {bookingModalData.adminNotes || "None"}
                          </p>
                        </div>
                      </>
                    )}
                    {!isManual && (
                      <div>
                        <span className="abd-meta-label">Razorpay Payment ID</span>
                        <p className="abd-meta-value abd-mono">
                          {bookingModalData.razorpayPaymentId ||
                            bookingModalData.payment?.razorpayPaymentId ||
                            "—"}
                        </p>
                      </div>
                    )}
                    <div>
                      <span className="abd-meta-label">Created At</span>
                      <p className="abd-meta-value">
                        {formatDateTime(bookingModalData.createdAt)}
                      </p>
                    </div>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: "10px",
                      paddingTop: "10px",
                      borderTop: "1px solid #eeeeee",
                    }}
                  >
                    {cust.id ? (
                      <Link
                        to={`/admin/users/${cust.id}`}
                        className="abd-link"
                        style={{ fontSize: "12px" }}
                      >
                        Open Customer Account Page →
                      </Link>
                    ) : (
                      <span style={{ fontSize: "11px", color: "#6b7280" }}>
                        Guest / Walk-in customer
                      </span>
                    )}
                    <button
                      type="button"
                      className="abd-btn"
                      onClick={() => setBookingModalData(null)}
                    >
                      Close
                    </button>
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}

      {/* Block Dates Modal */}
      {showBlockModal && (
        <div
          className="abd-modal-backdrop"
          onClick={() => !savingBlock && setShowBlockModal(false)}
        >
          <div className="abd-modal" onClick={(e) => e.stopPropagation()}>
            <div className="abd-modal-header">
              <div>
                <h2 className="abd-modal-title">
                  {editingBlockId ? "Edit Blocked Dates" : "Block Dates"}
                </h2>
                <p className="abd-modal-subtitle">
                  Mark dates unavailable for maintenance, repair, personal use, or other reasons.
                </p>
              </div>
              <button
                type="button"
                className="abd-modal-close"
                disabled={savingBlock}
                onClick={() => setShowBlockModal(false)}
                aria-label="Close block modal"
              >
                ✕
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                submitBlockDates("");
              }}
            >
              <div className="abd-form-grid">
                <div className="abd-form-full">
                  <label className="abd-meta-label">Select Bike *</label>
                  <select
                    required
                    disabled={Boolean(editingBlockId)}
                    value={blockForm.bikeId}
                    onChange={(e) =>
                      setBlockForm((prev) => ({ ...prev, bikeId: e.target.value }))
                    }
                    className="abd-select"
                  >
                    {(allBikes.length > 0 ? allBikes : [bike]).filter(Boolean).map((b) => (
                      <option key={b._id} value={b._id}>
                        {b.name} ({b.category})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="abd-meta-label">Start Date *</label>
                  <input
                    type="date"
                    required
                    value={blockForm.startDate}
                    onChange={(e) =>
                      setBlockForm((prev) => ({
                        ...prev,
                        startDate: e.target.value,
                        endDate:
                          prev.endDate < e.target.value
                            ? e.target.value
                            : prev.endDate,
                      }))
                    }
                    className="abd-input"
                  />
                </div>

                <div>
                  <label className="abd-meta-label">End Date *</label>
                  <input
                    type="date"
                    required
                    min={blockForm.startDate}
                    value={blockForm.endDate}
                    onChange={(e) =>
                      setBlockForm((prev) => ({ ...prev, endDate: e.target.value }))
                    }
                    className="abd-input"
                  />
                </div>

                <div className="abd-form-full">
                  <label className="abd-meta-label">Reason for Blocking *</label>
                  <select
                    value={blockForm.reason}
                    onChange={(e) =>
                      setBlockForm((prev) => ({ ...prev, reason: e.target.value }))
                    }
                    className="abd-select"
                  >
                    {BLOCK_REASONS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="abd-form-full">
                  <label className="abd-meta-label">Admin Notes</label>
                  <textarea
                    rows="3"
                    placeholder="Optional internal notes (e.g. brake pad replacement, scheduled service)..."
                    value={blockForm.notes}
                    onChange={(e) =>
                      setBlockForm((prev) => ({ ...prev, notes: e.target.value }))
                    }
                    className="abd-textarea"
                  />
                </div>
              </div>

              {blockConflicts.length > 0 && (
                <div className="abd-conflict-box">
                  <p className="abd-conflict-title">
                    Active Booking Conflict Detected
                  </p>
                  <p style={{ margin: 0, fontSize: "12px", color: "#7f1d1d" }}>
                    {blockConflictMessage}
                  </p>
                  <ul className="abd-conflict-list">
                    {blockConflicts.map((c) => (
                      <li key={c._id}>
                        <strong>{c.customerName}</strong> —{" "}
                        {formatDate(c.startDate)} to {formatDate(c.endDate)} ({c.status})
                      </li>
                    ))}
                  </ul>
                  <button
                    type="button"
                    className="abd-btn abd-btn--danger abd-btn--sm"
                    disabled={savingBlock}
                    onClick={() => submitBlockDates("cancel_conflicting")}
                  >
                    Cancel Conflicting Booking(s) & Apply Block
                  </button>
                </div>
              )}

              <div
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: "10px",
                  marginTop: "18px",
                }}
              >
                <button
                  type="button"
                  className="abd-btn"
                  disabled={savingBlock}
                  onClick={() => setShowBlockModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="abd-btn abd-btn--danger"
                  disabled={savingBlock}
                >
                  {savingBlock
                    ? "Saving..."
                    : editingBlockId
                    ? "Update Block"
                    : "Save Date Block"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create Manual Booking Modal */}
      {showManualModal && (
        <div
          className="abd-modal-backdrop"
          onClick={() => !savingManual && setShowManualModal(false)}
        >
          <div className="abd-modal" onClick={(e) => e.stopPropagation()}>
            <div className="abd-modal-header">
              <div>
                <h2 className="abd-modal-title">Create Manual Booking</h2>
                <p className="abd-modal-subtitle">
                  Create a walk-in or phone booking directly in MongoDB without creating fake user accounts.
                </p>
              </div>
              <button
                type="button"
                className="abd-modal-close"
                disabled={savingManual}
                onClick={() => setShowManualModal(false)}
                aria-label="Close manual booking modal"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmitManualBooking}>
              <div className="abd-form-grid">
                <div className="abd-form-full">
                  <label className="abd-meta-label">
                    Associate Existing Customer (Optional)
                  </label>
                  <select
                    value={manualForm.customerId}
                    onChange={(e) => handleSelectExistingCustomer(e.target.value)}
                    className="abd-select"
                  >
                    <option value="">
                      — Walk-in / Guest Customer (No user account) —
                    </option>
                    {customers.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.fullName} ({c.phone || c.email})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="abd-meta-label">Customer Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="Full name"
                    value={manualForm.customerName}
                    onChange={(e) =>
                      setManualForm((prev) => ({
                        ...prev,
                        customerName: e.target.value,
                      }))
                    }
                    className="abd-input"
                  />
                </div>

                <div>
                  <label className="abd-meta-label">Phone Number *</label>
                  <input
                    type="tel"
                    required
                    placeholder="10-digit phone number"
                    value={manualForm.phone}
                    onChange={(e) =>
                      setManualForm((prev) => ({ ...prev, phone: e.target.value }))
                    }
                    className="abd-input"
                  />
                </div>

                <div>
                  <label className="abd-meta-label">Email Address (Optional)</label>
                  <input
                    type="email"
                    placeholder="customer@example.com"
                    value={manualForm.email}
                    onChange={(e) =>
                      setManualForm((prev) => ({ ...prev, email: e.target.value }))
                    }
                    className="abd-input"
                  />
                </div>

                <div>
                  <label className="abd-meta-label">Select Bike *</label>
                  <select
                    required
                    value={manualForm.bikeId}
                    onChange={(e) => {
                      const nextBikeId = e.target.value;
                      const found = allBikes.find((b) => b._id === nextBikeId);
                      const nextRate = found ? String(found.price) : manualForm.dailyPrice;
                      setManualForm((prev) => ({
                        ...prev,
                        bikeId: nextBikeId,
                        dailyPrice: nextRate,
                        totalAmount: recalcManualTotal(
                          nextBikeId,
                          prev.startDate,
                          prev.endDate,
                          nextRate
                        ),
                      }));
                    }}
                    className="abd-select"
                  >
                    {(allBikes.length > 0 ? allBikes : [bike]).filter(Boolean).map((b) => (
                      <option key={b._id} value={b._id}>
                        {b.name} — ₹{b.price}/day
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="abd-meta-label">Pickup Date *</label>
                  <input
                    type="date"
                    required
                    value={manualForm.startDate}
                    onChange={(e) => {
                      const nextStart = e.target.value;
                      const nextEnd =
                        manualForm.endDate <= nextStart
                          ? addDaysToDayKey(nextStart, 1)
                          : manualForm.endDate;
                      setManualForm((prev) => ({
                        ...prev,
                        startDate: nextStart,
                        endDate: nextEnd,
                        totalAmount: recalcManualTotal(
                          prev.bikeId,
                          nextStart,
                          nextEnd,
                          prev.dailyPrice
                        ),
                      }));
                    }}
                    className="abd-input"
                  />
                </div>

                <div>
                  <label className="abd-meta-label">Return Date *</label>
                  <input
                    type="date"
                    required
                    min={addDaysToDayKey(manualForm.startDate, 1)}
                    value={manualForm.endDate}
                    onChange={(e) => {
                      const nextEnd = e.target.value;
                      setManualForm((prev) => ({
                        ...prev,
                        endDate: nextEnd,
                        totalAmount: recalcManualTotal(
                          prev.bikeId,
                          prev.startDate,
                          nextEnd,
                          prev.dailyPrice
                        ),
                      }));
                    }}
                    className="abd-input"
                  />
                </div>

                <div>
                  <label className="abd-meta-label">Daily Rental Price (₹) *</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={manualForm.dailyPrice}
                    onChange={(e) => {
                      const nextRate = e.target.value;
                      setManualForm((prev) => ({
                        ...prev,
                        dailyPrice: nextRate,
                        totalAmount: recalcManualTotal(
                          prev.bikeId,
                          prev.startDate,
                          prev.endDate,
                          nextRate
                        ),
                      }));
                    }}
                    className="abd-input"
                  />
                </div>

                <div>
                  <label className="abd-meta-label">Total Rental Amount (₹) *</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={manualForm.totalAmount}
                    onChange={(e) =>
                      setManualForm((prev) => ({
                        ...prev,
                        totalAmount: e.target.value,
                      }))
                    }
                    className="abd-input"
                  />
                </div>

                <div>
                  <label className="abd-meta-label">Booking Status</label>
                  <select
                    value={manualForm.bookingStatus}
                    onChange={(e) =>
                      setManualForm((prev) => ({
                        ...prev,
                        bookingStatus: e.target.value,
                      }))
                    }
                    className="abd-select"
                  >
                    <option value="Confirmed">Confirmed</option>
                    <option value="Pending">Pending</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>

                <div>
                  <label className="abd-meta-label">Payment Status</label>
                  <select
                    value={manualForm.paymentStatus}
                    onChange={(e) =>
                      setManualForm((prev) => ({
                        ...prev,
                        paymentStatus: e.target.value,
                        paymentConfirmed:
                          e.target.value === "Paid" ? prev.paymentConfirmed : false,
                      }))
                    }
                    className="abd-select"
                  >
                    <option value="Pending">Pending</option>
                    <option value="Paid">Paid (Confirmed)</option>
                  </select>
                </div>

                <div>
                  <label className="abd-meta-label">Pickup Hub</label>
                  <select
                    value={manualForm.pickupLocation}
                    onChange={(e) =>
                      setManualForm((prev) => ({
                        ...prev,
                        pickupLocation: e.target.value,
                      }))
                    }
                    className="abd-select"
                  >
                    {PICKUP_LOCATIONS.map((hub) => (
                      <option key={hub} value={hub}>
                        {hub}
                      </option>
                    ))}
                  </select>
                </div>

                {manualForm.paymentStatus === "Paid" && (
                  <div className="abd-form-full">
                    <label
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                        fontSize: "12px",
                        fontWeight: 700,
                        color: "#18864b",
                        cursor: "pointer",
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={manualForm.paymentConfirmed}
                        onChange={(e) =>
                          setManualForm((prev) => ({
                            ...prev,
                            paymentConfirmed: e.target.checked,
                          }))
                        }
                      />
                      I confirm full payment has actually been received from the customer.
                    </label>
                  </div>
                )}

                <div className="abd-form-full">
                  <label className="abd-meta-label">Admin Notes</label>
                  <textarea
                    rows="2"
                    placeholder="Optional admin notes (e.g. cash paid at Ernakulam hub, ID verified)..."
                    value={manualForm.adminNotes}
                    onChange={(e) =>
                      setManualForm((prev) => ({
                        ...prev,
                        adminNotes: e.target.value,
                      }))
                    }
                    className="abd-textarea"
                  />
                </div>
              </div>

              <div
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: "10px",
                  marginTop: "18px",
                }}
              >
                <button
                  type="button"
                  className="abd-btn"
                  disabled={savingManual}
                  onClick={() => setShowManualModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="abd-btn abd-btn--purple"
                  disabled={savingManual}
                >
                  {savingManual ? "Creating..." : "Create Manual Booking"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Bike Modal */}
      {showEditModal && (
        <div
          className="abd-modal-backdrop"
          onClick={() => !savingEdit && setShowEditModal(false)}
        >
          <div className="abd-modal" onClick={(e) => e.stopPropagation()}>
            <div className="abd-modal-header">
              <div>
                <h2 className="abd-modal-title">Edit Vehicle</h2>
                <p className="abd-modal-subtitle">
                  Update details for {bike?.name}.
                </p>
              </div>
              <button
                type="button"
                className="abd-modal-close"
                disabled={savingEdit}
                onClick={() => setShowEditModal(false)}
                aria-label="Close edit modal"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveBikeEdit}>
              <div className="abd-form-grid">
                <div className="abd-form-full">
                  <label className="abd-meta-label">Vehicle Name *</label>
                  <input
                    type="text"
                    required
                    value={editForm.name}
                    onChange={(e) =>
                      setEditForm((prev) => ({ ...prev, name: e.target.value }))
                    }
                    className="abd-input"
                  />
                </div>

                <div>
                  <label className="abd-meta-label">Engine / Subtype *</label>
                  <input
                    type="text"
                    required
                    value={editForm.type}
                    onChange={(e) =>
                      setEditForm((prev) => ({ ...prev, type: e.target.value }))
                    }
                    className="abd-input"
                  />
                </div>

                <div>
                  <label className="abd-meta-label">Category *</label>
                  <select
                    value={editForm.category}
                    onChange={(e) =>
                      setEditForm((prev) => ({
                        ...prev,
                        category: e.target.value,
                      }))
                    }
                    className="abd-select"
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="abd-meta-label">Daily Rate (₹) *</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={editForm.price}
                    onChange={(e) =>
                      setEditForm((prev) => ({ ...prev, price: e.target.value }))
                    }
                    className="abd-input"
                  />
                </div>

                <div>
                  <label className="abd-meta-label">Image URL *</label>
                  <input
                    type="url"
                    required
                    value={editForm.image}
                    onChange={(e) =>
                      setEditForm((prev) => ({ ...prev, image: e.target.value }))
                    }
                    className="abd-input"
                  />
                </div>

                <div className="abd-form-full">
                  <label className="abd-meta-label">Description</label>
                  <textarea
                    rows="3"
                    value={editForm.description}
                    onChange={(e) =>
                      setEditForm((prev) => ({
                        ...prev,
                        description: e.target.value,
                      }))
                    }
                    className="abd-textarea"
                  />
                </div>

                <div className="abd-form-full" style={{ display: "flex", gap: "20px" }}>
                  <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "12px", fontWeight: 700, cursor: "pointer" }}>
                    <input
                      type="checkbox"
                      checked={editForm.featured}
                      onChange={(e) =>
                        setEditForm((prev) => ({
                          ...prev,
                          featured: e.target.checked,
                        }))
                      }
                    />
                    Featured Vehicle
                  </label>

                  <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "12px", fontWeight: 700, cursor: "pointer" }}>
                    <input
                      type="checkbox"
                      checked={editForm.isAvailable}
                      onChange={(e) =>
                        setEditForm((prev) => ({
                          ...prev,
                          isAvailable: e.target.checked,
                        }))
                      }
                    />
                    Available for Rental
                  </label>
                </div>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "18px" }}>
                <button
                  type="button"
                  className="abd-btn"
                  disabled={savingEdit}
                  onClick={() => setShowEditModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="abd-btn abd-btn--primary"
                  disabled={savingEdit}
                >
                  {savingEdit ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
