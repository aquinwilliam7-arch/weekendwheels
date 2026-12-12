import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import AdminSidebar from "../components/AdminSidebar";
import AdminNavbar from "../components/AdminNavbar";
import { adminFetch } from "../adminApi";
import { useModal } from "../../context/modalContext";

const INITIAL_FORM = {
  code: "",
  description: "",
  discountType: "percentage",
  discountValue: "",
  minOrderAmount: "",
  maxDiscountAmount: "",
  usageLimit: "",
  expiresAt: "",
  isActive: true,
};

export default function Coupons() {
  const navigate = useNavigate();
  const { showModal } = useModal();

  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [busyId, setBusyId] = useState("");

  useEffect(() => {
    let ignore = false;
    const fetchCoupons = async () => {
      try {
        const data = await adminFetch("/coupons", {}, navigate);
        if (!ignore) {
          setCoupons(data.coupons || []);
        }
      } catch (error) {
        if (!ignore) {
          toast.error(error.message || "Failed to load coupons.");
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    fetchCoupons();
    return () => {
      ignore = true;
    };
  }, [navigate]);

  const resetForm = () => {
    setForm(INITIAL_FORM);
    setEditingId(null);
  };

  const handleEdit = (coupon) => {
    setEditingId(coupon._id);
    setForm({
      code: coupon.code || "",
      description: coupon.description || "",
      discountType: coupon.discountType || "percentage",
      discountValue: String(coupon.discountValue ?? ""),
      minOrderAmount:
        coupon.minOrderAmount !== undefined && coupon.minOrderAmount !== null
          ? String(coupon.minOrderAmount)
          : "",
      maxDiscountAmount:
        coupon.maxDiscountAmount !== undefined &&
        coupon.maxDiscountAmount !== null
          ? String(coupon.maxDiscountAmount)
          : "",
      usageLimit:
        coupon.usageLimit !== undefined && coupon.usageLimit !== null
          ? String(coupon.usageLimit)
          : "",
      expiresAt: coupon.expiresAt ? String(coupon.expiresAt).slice(0, 10) : "",
      isActive: Boolean(coupon.isActive),
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.code.trim() || !form.discountValue) {
      toast.warning("Coupon code and discount value are required.");
      return;
    }

    const payload = {
      code: form.code.trim().toUpperCase(),
      description: form.description.trim(),
      discountType: form.discountType,
      discountValue: Number(form.discountValue),
      minOrderAmount: form.minOrderAmount ? Number(form.minOrderAmount) : 0,
      maxDiscountAmount: form.maxDiscountAmount
        ? Number(form.maxDiscountAmount)
        : null,
      usageLimit: form.usageLimit ? Number(form.usageLimit) : null,
      expiresAt: form.expiresAt || null,
      isActive: form.isActive,
    };

    try {
      setSaving(true);
      if (editingId) {
        const data = await adminFetch(
          `/coupons/${editingId}`,
          { method: "PUT", body: JSON.stringify(payload) },
          navigate
        );
        setCoupons((prev) =>
          prev.map((item) => (item._id === editingId ? data.coupon : item))
        );
        toast.success("Coupon updated successfully.");
      } else {
        const data = await adminFetch(
          "/coupons",
          { method: "POST", body: JSON.stringify(payload) },
          navigate
        );
        setCoupons((prev) => [data.coupon, ...prev]);
        toast.success("Coupon created successfully.");
      }
      resetForm();
    } catch (error) {
      toast.error(error.message);
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (coupon) => {
    try {
      setBusyId(coupon._id);
      const data = await adminFetch(
        `/coupons/${coupon._id}/toggle`,
        { method: "PATCH" },
        navigate
      );
      setCoupons((prev) =>
        prev.map((item) => (item._id === coupon._id ? data.coupon : item))
      );
      toast.success(data.message);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setBusyId("");
    }
  };

  const handleDelete = (coupon) => {
    showModal({
      title: "Delete Coupon",
      message: `Are you sure you want to delete coupon "${coupon.code}"?`,
      type: "warning",
      showCancel: true,
      confirmText: "Delete Coupon",
      cancelText: "Cancel",
      onConfirm: async () => {
        try {
          setBusyId(coupon._id);
          await adminFetch(
            `/coupons/${coupon._id}`,
            { method: "DELETE" },
            navigate
          );
          setCoupons((prev) => prev.filter((item) => item._id !== coupon._id));
          if (editingId === coupon._id) {
            resetForm();
          }
          toast.success("Coupon deleted successfully.");
        } catch (error) {
          toast.error(error.message);
        } finally {
          setBusyId("");
        }
      },
    });
  };

  const inputClass =
    "w-full h-10 px-3 border border-[#ddd] rounded-md text-xs outline-none bg-white focus:border-[#ff571b]";

  return (
    <div className="flex max-[500px]:flex-col min-h-screen bg-[#f5f6fa] font-sans">
      <AdminSidebar />

      <main className="flex-1 p-[35px] max-[700px]:p-5 min-w-0">
        <AdminNavbar
          title="Coupon Management"
          subtitle="Create, activate, and manage promotional discount codes for cart and Razorpay checkout."
        />

        <div className="grid grid-cols-[360px_minmax(0,1fr)] max-[1050px]:grid-cols-1 gap-6 items-start">
          {/* Create / Edit Coupon Form */}
          <section className="bg-white p-6 rounded-[10px] shadow-[0_3px_15px_rgba(0,0,0,0.04)]">
            <h2 className="text-base font-bold text-[#222] mt-0 mb-4">
              {editingId ? "Edit Coupon" : "Create New Coupon"}
            </h2>

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label className="block text-[11px] font-bold text-[#444] mb-1">
                  COUPON CODE *
                </label>
                <input
                  type="text"
                  placeholder="e.g. WEEKEND10"
                  value={form.code}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      code: e.target.value.toUpperCase(),
                    }))
                  }
                  className={inputClass}
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#444] mb-1">
                  DESCRIPTION
                </label>
                <input
                  type="text"
                  placeholder="e.g. 10% off weekend rentals"
                  value={form.description}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, description: e.target.value }))
                  }
                  className={inputClass}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-[#444] mb-1">
                    DISCOUNT TYPE
                  </label>
                  <select
                    value={form.discountType}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        discountType: e.target.value,
                      }))
                    }
                    className={inputClass}
                  >
                    <option value="percentage">Percentage (%)</option>
                    <option value="fixed">Fixed (₹)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#444] mb-1">
                    VALUE *
                  </label>
                  <input
                    type="number"
                    min="1"
                    placeholder={form.discountType === "percentage" ? "10" : "200"}
                    value={form.discountValue}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        discountValue: e.target.value,
                      }))
                    }
                    className={inputClass}
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-[#444] mb-1">
                    MIN ORDER (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    placeholder="0"
                    value={form.minOrderAmount}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        minOrderAmount: e.target.value,
                      }))
                    }
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#444] mb-1">
                    MAX DISCOUNT (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    placeholder="Optional"
                    value={form.maxDiscountAmount}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        maxDiscountAmount: e.target.value,
                      }))
                    }
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-[#444] mb-1">
                    USAGE LIMIT
                  </label>
                  <input
                    type="number"
                    min="1"
                    placeholder="Unlimited"
                    value={form.usageLimit}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        usageLimit: e.target.value,
                      }))
                    }
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#444] mb-1">
                    EXPIRES ON
                  </label>
                  <input
                    type="date"
                    value={form.expiresAt}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, expiresAt: e.target.value }))
                    }
                    className={inputClass}
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs font-semibold text-[#333] cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, isActive: e.target.checked }))
                  }
                />
                Coupon is active
              </label>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 h-11 bg-[#ff571b] text-white border-none rounded-md text-xs font-extrabold cursor-pointer hover:not-disabled:bg-[#e84912] disabled:opacity-60"
                >
                  {saving
                    ? "SAVING..."
                    : editingId
                    ? "UPDATE COUPON"
                    : "CREATE COUPON"}
                </button>
                {editingId && (
                  <button
                    type="button"
                    onClick={resetForm}
                    className="px-4 h-11 bg-white border border-[#ddd] rounded-md text-xs font-bold text-[#444] cursor-pointer hover:bg-[#f8f9fa]"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </section>

          {/* Coupons List */}
          <section className="bg-white p-5 rounded-[10px] shadow-[0_3px_15px_rgba(0,0,0,0.04)] overflow-x-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-[#222] m-0">
                Active & Scheduled Coupons ({coupons.length})
              </h2>
            </div>

            {loading ? (
              <p className="text-sm text-[#777] text-center py-10">
                Loading coupons...
              </p>
            ) : coupons.length === 0 ? (
              <p className="text-sm text-[#777] text-center py-10">
                No coupons created yet. Add one using the form. (Note: WEEKEND5 works as a built-in fallback until customized here.)
              </p>
            ) : (
              <table className="w-full border-collapse text-left min-w-[620px]">
                <thead>
                  <tr className="border-b border-[#eee] text-[11px] font-extrabold text-[#777] uppercase">
                    <th className="py-3 px-3">Code</th>
                    <th className="py-3 px-3">Discount</th>
                    <th className="py-3 px-3">Limits</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f1f3f5] text-xs">
                  {coupons.map((coupon) => (
                    <tr key={coupon._id} className="hover:bg-[#fafafa]">
                      <td className="py-3.5 px-3">
                        <div className="font-black text-[#172033] text-sm">
                          {coupon.code}
                        </div>
                        <div className="text-[11px] text-[#777]">
                          {coupon.description || "No description"}
                        </div>
                      </td>
                      <td className="py-3.5 px-3 font-bold text-[#ff571b]">
                        {coupon.discountType === "fixed"
                          ? `₹${coupon.discountValue}`
                          : `${coupon.discountValue}%`}
                        {coupon.maxDiscountAmount
                          ? ` (Max ₹${coupon.maxDiscountAmount})`
                          : ""}
                      </td>
                      <td className="py-3.5 px-3 text-[11px] text-[#555]">
                        <div>Min: ₹{coupon.minOrderAmount || 0}</div>
                        <div>
                          Used: {coupon.usedCount || 0}
                          {coupon.usageLimit ? ` / ${coupon.usageLimit}` : ""}
                        </div>
                        {coupon.expiresAt && (
                          <div>
                            Exp: {String(coupon.expiresAt).slice(0, 10)}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-3">
                        <button
                          type="button"
                          disabled={busyId === coupon._id}
                          onClick={() => handleToggle(coupon)}
                          className={`border-none px-2.5 py-1 rounded text-[10px] font-bold cursor-pointer ${
                            coupon.isActive
                              ? "bg-[#e9f8ef] text-[#18864b]"
                              : "bg-[#f3f4f6] text-[#6b7280]"
                          }`}
                        >
                          {coupon.isActive ? "Active" : "Inactive"}
                        </button>
                      </td>
                      <td className="py-3.5 px-3 text-right">
                        <div className="inline-flex gap-2">
                          <button
                            type="button"
                            onClick={() => handleEdit(coupon)}
                            className="px-2.5 py-1.5 rounded border border-[#ddd] bg-white text-[11px] font-bold text-[#333] cursor-pointer hover:border-[#ff571b] hover:text-[#ff571b]"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            disabled={busyId === coupon._id}
                            onClick={() => handleDelete(coupon)}
                            className="px-2.5 py-1.5 rounded border border-[#f5b8b8] bg-[#fdecec] text-[11px] font-bold text-[#b42318] cursor-pointer hover:bg-[#dc2626] hover:text-white"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
