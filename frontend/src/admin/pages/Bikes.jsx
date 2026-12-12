import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import AdminSidebar from "../components/AdminSidebar";
import AdminNavbar from "../components/AdminNavbar";
import { adminFetch, API_BASE_URL, parseJsonResponse } from "../adminApi";
import { useModal } from "../../context/modalContext";

const CATEGORIES = ["Cruiser", "Adventure", "Scooter", "Sports", "Electric"];

const INITIAL_FORM = {
  name: "",
  type: "",
  category: "Cruiser",
  price: "",
  image: "",
  description: "",
  featured: false,
  isAvailable: true,
};

export default function Bikes() {
  const navigate = useNavigate();
  const { showModal } = useModal();

  const [bikes, setBikes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [busyId, setBusyId] = useState("");

  useEffect(() => {
    let ignore = false;
    const fetchBikes = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/bikes`);
        const data = await parseJsonResponse(response);
        if (!response.ok) {
          throw new Error(data.message || "Failed to load vehicles.");
        }
        if (!ignore) {
          setBikes(data.bikes || []);
        }
      } catch (error) {
        if (!ignore) {
          toast.error(error.message || "Failed to load vehicles.");
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    fetchBikes();
    return () => {
      ignore = true;
    };
  }, []);

  const resetForm = () => {
    setForm(INITIAL_FORM);
    setEditingId(null);
  };

  const handleEdit = (bike) => {
    setEditingId(bike._id);
    setForm({
      name: bike.name || "",
      type: bike.type || "",
      category: bike.category || "Cruiser",
      price: String(bike.price ?? ""),
      image: bike.image || "",
      description: bike.description || "",
      featured: Boolean(bike.featured),
      isAvailable: bike.isAvailable !== false,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.name.trim() || !form.type.trim() || !form.price || !form.image.trim()) {
      toast.warning("Name, type, price, and image URL are required.");
      return;
    }

    const payload = {
      name: form.name.trim(),
      type: form.type.trim(),
      category: form.category,
      price: Number(form.price),
      image: form.image.trim(),
      description: form.description.trim(),
      featured: form.featured,
      isAvailable: form.isAvailable,
    };

    try {
      setSaving(true);
      if (editingId) {
        const data = await adminFetch(
          `/bikes/${editingId}`,
          { method: "PUT", body: JSON.stringify(payload) },
          navigate
        );
        setBikes((prev) =>
          prev.map((item) => (item._id === editingId ? data.bike : item))
        );
        toast.success("Vehicle updated successfully.");
      } else {
        const data = await adminFetch(
          "/bikes",
          { method: "POST", body: JSON.stringify(payload) },
          navigate
        );
        setBikes((prev) => [data.bike, ...prev]);
        toast.success("Vehicle added successfully.");
      }
      resetForm();
    } catch (error) {
      toast.error(error.message);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleAvailability = async (bike) => {
    try {
      setBusyId(bike._id);
      const data = await adminFetch(
        `/bikes/${bike._id}/availability`,
        { method: "PATCH" },
        navigate
      );
      setBikes((prev) =>
        prev.map((item) => (item._id === bike._id ? data.bike : item))
      );
      toast.success(data.message);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setBusyId("");
    }
  };

  const handleDelete = (bike) => {
    showModal({
      title: "Delete Vehicle",
      message: `Are you sure you want to remove "${bike.name}" from your fleet?`,
      type: "warning",
      showCancel: true,
      confirmText: "Delete Vehicle",
      cancelText: "Cancel",
      onConfirm: async () => {
        try {
          setBusyId(bike._id);
          await adminFetch(
            `/bikes/${bike._id}`,
            { method: "DELETE" },
            navigate
          );
          setBikes((prev) => prev.filter((item) => item._id !== bike._id));
          if (editingId === bike._id) {
            resetForm();
          }
          toast.success("Vehicle deleted successfully.");
        } catch (error) {
          toast.error(error.message);
        } finally {
          setBusyId("");
        }
      },
    });
  };

  const filteredBikes = bikes.filter((bike) => {
    const matchesCat =
      categoryFilter === "All" || bike.category === categoryFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      bike.name?.toLowerCase().includes(q) ||
      bike.type?.toLowerCase().includes(q) ||
      bike.category?.toLowerCase().includes(q);
    return matchesCat && matchesSearch;
  });

  const inputClass =
    "w-full h-10 px-3 border border-[#ddd] rounded-md text-xs outline-none bg-white focus:border-[#ff571b]";

  return (
    <div className="flex max-[500px]:flex-col min-h-screen bg-[#f5f6fa] font-sans">
      <AdminSidebar />

      <main className="flex-1 p-[35px] max-[700px]:p-5 min-w-0">
        <AdminNavbar
          title="Vehicle Management"
          subtitle="Add new motorcycles & scooters, edit pricing, toggle featured status and availability."
        />

        <div className="grid grid-cols-[360px_minmax(0,1fr)] max-[1050px]:grid-cols-1 gap-6 items-start">
          {/* Add / Edit Vehicle Form */}
          <section className="bg-white p-6 rounded-[10px] shadow-[0_3px_15px_rgba(0,0,0,0.04)]">
            <h2 className="text-base font-bold text-[#222] mt-0 mb-4">
              {editingId ? "Edit Vehicle" : "Add New Vehicle"}
            </h2>

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label className="block text-[11px] font-bold text-[#444] mb-1">
                  VEHICLE NAME *
                </label>
                <input
                  type="text"
                  placeholder="e.g. Royal Enfield Classic 350"
                  value={form.name}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, name: e.target.value }))
                  }
                  className={inputClass}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-[#444] mb-1">
                    SUBTYPE / ENGINE *
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 350cc · Petrol"
                    value={form.type}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, type: e.target.value }))
                    }
                    className={inputClass}
                    required
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#444] mb-1">
                    CATEGORY *
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, category: e.target.value }))
                    }
                    className={inputClass}
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#444] mb-1">
                  DAILY RATE (₹) *
                </label>
                <input
                  type="number"
                  min="0"
                  placeholder="e.g. 1200"
                  value={form.price}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, price: e.target.value }))
                  }
                  className={inputClass}
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#444] mb-1">
                  IMAGE URL *
                </label>
                <input
                  type="url"
                  placeholder="https://..."
                  value={form.image}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, image: e.target.value }))
                  }
                  className={inputClass}
                  required
                />
              </div>

              {form.image && (
                <div className="h-32 w-full rounded-md overflow-hidden bg-[#f4f4f5] border border-[#eee]">
                  <img
                    src={form.image}
                    alt="Preview"
                    className="w-full h-full object-cover"
                  />
                </div>
              )}

              <div>
                <label className="block text-[11px] font-bold text-[#444] mb-1">
                  DESCRIPTION
                </label>
                <textarea
                  rows="3"
                  placeholder="Short description of the vehicle..."
                  value={form.description}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, description: e.target.value }))
                  }
                  className="w-full p-3 border border-[#ddd] rounded-md text-xs outline-none bg-white focus:border-[#ff571b]"
                />
              </div>

              <div className="flex gap-5 pt-1">
                <label className="flex items-center gap-2 text-xs font-semibold text-[#333] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.featured}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, featured: e.target.checked }))
                    }
                  />
                  Featured on Home
                </label>

                <label className="flex items-center gap-2 text-xs font-semibold text-[#333] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isAvailable}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        isAvailable: e.target.checked,
                      }))
                    }
                  />
                  Available
                </label>
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 h-11 bg-[#ff571b] text-white border-none rounded-md text-xs font-extrabold cursor-pointer hover:not-disabled:bg-[#e84912] disabled:opacity-60"
                >
                  {saving
                    ? "SAVING..."
                    : editingId
                    ? "UPDATE VEHICLE"
                    : "ADD VEHICLE"}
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

          {/* Fleet List */}
          <section className="space-y-4">
            <div className="bg-white p-4 rounded-[10px] shadow-[0_3px_15px_rgba(0,0,0,0.04)] flex max-[700px]:flex-col gap-3 items-center justify-between">
              <input
                type="text"
                placeholder="Search fleet by name or type..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full max-w-[300px] h-10 px-3 border border-[#ddd] rounded-md text-xs outline-none focus:border-[#ff571b]"
              />

              <div className="flex items-center gap-1.5 flex-wrap">
                {["All", ...CATEGORIES].map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`px-2.5 py-1.5 rounded text-[11px] font-bold border cursor-pointer ${
                      categoryFilter === cat
                        ? "bg-[#ff571b] text-white border-[#ff571b]"
                        : "bg-white text-[#555] border-[#ddd] hover:border-[#ff571b]"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-white p-5 rounded-[10px] shadow-[0_3px_15px_rgba(0,0,0,0.04)] overflow-x-auto">
              {loading ? (
                <p className="text-sm text-[#777] text-center py-10">
                  Loading vehicles...
                </p>
              ) : filteredBikes.length === 0 ? (
                <p className="text-sm text-[#777] text-center py-10">
                  No vehicles match your filter.
                </p>
              ) : (
                <table className="w-full border-collapse text-left min-w-[640px]">
                  <thead>
                    <tr className="border-b border-[#eee] text-[11px] font-extrabold text-[#777] uppercase">
                      <th className="py-3 px-3">Vehicle</th>
                      <th className="py-3 px-3">Category</th>
                      <th className="py-3 px-3">Price / Day</th>
                      <th className="py-3 px-3">Availability</th>
                      <th className="py-3 px-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#f1f3f5] text-xs">
                    {filteredBikes.map((bike) => (
                      <tr key={bike._id} className="hover:bg-[#fafafa]">
                        <td className="py-3.5 px-3">
                          <div className="flex items-center gap-3">
                            <Link
                              to={`/admin/bikes/${bike._id}`}
                              className="shrink-0 block"
                            >
                              <img
                                src={bike.image}
                                alt={bike.name}
                                className="w-14 h-10 object-cover rounded bg-[#f4f4f5] hover:opacity-85 transition-opacity"
                              />
                            </Link>
                            <div>
                              <div className="font-bold text-[#222] text-sm">
                                <Link
                                  to={`/admin/bikes/${bike._id}`}
                                  className="text-[#222] no-underline hover:text-[#ff571b] hover:underline transition-colors"
                                >
                                  {bike.name}
                                </Link>
                                {bike.featured && (
                                  <span className="ml-2 px-1.5 py-0.5 rounded bg-[#fff0e9] text-[#ff571b] text-[9px] font-extrabold">
                                    FEATURED
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-[#777]">
                                {bike.type}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-3 font-semibold text-[#444]">
                          {bike.category}
                        </td>
                        <td className="py-3.5 px-3 font-black text-[#222]">
                          ₹{(bike.price || 0).toLocaleString("en-IN")}
                        </td>
                        <td className="py-3.5 px-3">
                          <button
                            type="button"
                            disabled={busyId === bike._id}
                            onClick={() => handleToggleAvailability(bike)}
                            className={`border-none px-2.5 py-1 rounded text-[10px] font-bold cursor-pointer ${
                              bike.isAvailable !== false
                                ? "bg-[#e9f8ef] text-[#18864b]"
                                : "bg-[#fdecec] text-[#b42318]"
                            }`}
                          >
                            {bike.isAvailable !== false
                              ? "Available"
                              : "Unavailable"}
                          </button>
                        </td>
                        <td className="py-3.5 px-3 text-right">
                          <div className="inline-flex gap-2">
                            <button
                              type="button"
                              onClick={() => handleEdit(bike)}
                              className="px-2.5 py-1.5 rounded border border-[#ddd] bg-white text-[11px] font-bold text-[#333] cursor-pointer hover:border-[#ff571b] hover:text-[#ff571b]"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              disabled={busyId === bike._id}
                              onClick={() => handleDelete(bike)}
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
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
