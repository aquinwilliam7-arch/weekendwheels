import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import AdminSidebar from "../components/AdminSidebar";
import AdminNavbar from "../components/AdminNavbar";
import { adminFetch } from "../adminApi";
import { useModal } from "../../context/modalContext";

export default function Users() {
  const navigate = useNavigate();
  const { showModal } = useModal();

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [busyId, setBusyId] = useState("");

  useEffect(() => {
    let ignore = false;
    const fetchUsers = async () => {
      try {
        const data = await adminFetch("/auth/admin/users", {}, navigate);
        if (!ignore) {
          setUsers(data.users || []);
        }
      } catch (error) {
        if (!ignore) {
          toast.error(error.message || "Failed to load users.");
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    fetchUsers();
    return () => {
      ignore = true;
    };
  }, [navigate]);

  const handleToggleRole = async (user) => {
    const nextRole = user.role === "admin" ? "rider" : "admin";
    try {
      setBusyId(user._id);
      const data = await adminFetch(
        `/auth/admin/users/${user._id}`,
        {
          method: "PATCH",
          body: JSON.stringify({ role: nextRole }),
        },
        navigate
      );
      setUsers((prev) =>
        prev.map((item) => (item._id === user._id ? data.user : item))
      );
      toast.success(`${user.fullName} is now ${nextRole}.`);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setBusyId("");
    }
  };

  const handleToggleVerified = async (user) => {
    try {
      setBusyId(user._id);
      const data = await adminFetch(
        `/auth/admin/users/${user._id}`,
        {
          method: "PATCH",
          body: JSON.stringify({ isEmailVerified: !user.isEmailVerified }),
        },
        navigate
      );
      setUsers((prev) =>
        prev.map((item) => (item._id === user._id ? data.user : item))
      );
      toast.success(
        `${user.fullName} marked as ${
          data.user.isEmailVerified ? "verified" : "unverified"
        }.`
      );
    } catch (error) {
      toast.error(error.message);
    } finally {
      setBusyId("");
    }
  };

  const handleDeleteUser = (user) => {
    showModal({
      title: "Delete User",
      message: `Are you sure you want to delete ${user.fullName} (${user.email})? This action cannot be undone.`,
      type: "warning",
      showCancel: true,
      confirmText: "Delete User",
      cancelText: "Cancel",
      onConfirm: async () => {
        try {
          setBusyId(user._id);
          await adminFetch(
            `/auth/admin/users/${user._id}`,
            { method: "DELETE" },
            navigate
          );
          setUsers((prev) => prev.filter((item) => item._id !== user._id));
          toast.success("User deleted successfully.");
        } catch (error) {
          toast.error(error.message);
        } finally {
          setBusyId("");
        }
      },
    });
  };

  const filteredUsers = users.filter((user) => {
    const matchesRole = roleFilter === "all" || user.role === roleFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      user.fullName?.toLowerCase().includes(q) ||
      user.email?.toLowerCase().includes(q) ||
      user.phone?.toLowerCase().includes(q) ||
      user.drivingLicence?.toLowerCase().includes(q);
    return matchesRole && matchesSearch;
  });

  const riderCount = users.filter((u) => u.role === "rider").length;
  const adminCount = users.filter((u) => u.role === "admin").length;
  const googleCount = users.filter((u) => Boolean(u.googleId)).length;

  return (
    <div className="flex max-[500px]:flex-col min-h-screen bg-[#f5f6fa] font-sans">
      <AdminSidebar />

      <main className="flex-1 p-[35px] max-[700px]:p-5 min-w-0">
        <AdminNavbar
          title="User Management"
          subtitle="View registered riders, manage verification status, roles, and accounts."
        />

        {/* Summary Cards */}
        <section className="grid grid-cols-4 max-[1000px]:grid-cols-2 max-[500px]:grid-cols-1 gap-4 mb-6">
          <div className="bg-white p-5 rounded-[10px] shadow-[0_3px_15px_rgba(0,0,0,0.04)]">
            <p className="text-xs font-semibold text-[#777] m-0">Total Accounts</p>
            <h2 className="text-2xl font-bold text-[#222] mt-2 mb-0">{users.length}</h2>
          </div>
          <div className="bg-white p-5 rounded-[10px] shadow-[0_3px_15px_rgba(0,0,0,0.04)]">
            <p className="text-xs font-semibold text-[#777] m-0">Riders</p>
            <h2 className="text-2xl font-bold text-[#222] mt-2 mb-0">{riderCount}</h2>
          </div>
          <div className="bg-white p-5 rounded-[10px] shadow-[0_3px_15px_rgba(0,0,0,0.04)]">
            <p className="text-xs font-semibold text-[#777] m-0">Admins</p>
            <h2 className="text-2xl font-bold text-[#ff571b] mt-2 mb-0">{adminCount}</h2>
          </div>
          <div className="bg-white p-5 rounded-[10px] shadow-[0_3px_15px_rgba(0,0,0,0.04)]">
            <p className="text-xs font-semibold text-[#777] m-0">Google Linked</p>
            <h2 className="text-2xl font-bold text-[#1d4ed8] mt-2 mb-0">{googleCount}</h2>
          </div>
        </section>

        {/* Search & Filter */}
        <section className="bg-white p-5 rounded-[10px] shadow-[0_3px_15px_rgba(0,0,0,0.04)] mb-6 flex max-[700px]:flex-col gap-3 items-center justify-between">
          <input
            type="text"
            placeholder="Search by name, email, phone, or driving licence..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full max-w-[420px] h-10 px-3.5 border border-[#ddd] rounded-md text-xs outline-none focus:border-[#ff571b]"
          />

          <div className="flex items-center gap-2 flex-wrap">
            {["all", "rider", "admin"].map((role) => (
              <button
                key={role}
                type="button"
                onClick={() => setRoleFilter(role)}
                className={`px-3.5 py-2 rounded-md text-xs font-bold uppercase border cursor-pointer ${
                  roleFilter === role
                    ? "bg-[#ff571b] text-white border-[#ff571b]"
                    : "bg-white text-[#555] border-[#ddd] hover:border-[#ff571b]"
                }`}
              >
                {role}
              </button>
            ))}
          </div>
        </section>

        {/* Users Table */}
        <section className="bg-white p-5 rounded-[10px] shadow-[0_3px_15px_rgba(0,0,0,0.04)] overflow-x-auto">
          {loading ? (
            <p className="text-sm text-[#777] text-center py-10">Loading users...</p>
          ) : filteredUsers.length === 0 ? (
            <p className="text-sm text-[#777] text-center py-10">
              No users match your search criteria.
            </p>
          ) : (
            <table className="w-full border-collapse text-left min-w-[780px]">
              <thead>
                <tr className="border-b border-[#eee] text-[11px] font-extrabold text-[#777] uppercase">
                  <th className="py-3 px-3">User</th>
                  <th className="py-3 px-3">Phone & Licence</th>
                  <th className="py-3 px-3">Provider</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3">Role</th>
                  <th className="py-3 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f1f3f5] text-xs">
                {filteredUsers.map((user) => (
                  <tr key={user._id} className="hover:bg-[#fafafa]">
                    <td className="py-3.5 px-3">
                      <Link
                        to={`/admin/users/${user._id}`}
                        className="inline-block font-bold text-[#222] text-sm no-underline hover:text-[#ff571b] hover:underline transition-colors"
                      >
                        {user.fullName}
                      </Link>
                      <div className="text-[#777] text-[11px]">{user.email}</div>
                    </td>
                    <td className="py-3.5 px-3">
                      <div className="font-semibold text-[#333]">{user.phone}</div>
                      <div className="text-[#888] text-[11px]">{user.drivingLicence}</div>
                    </td>
                    <td className="py-3.5 px-3">
                      <span
                        className={`inline-block px-2.5 py-1 rounded text-[10px] font-bold ${
                          user.googleId
                            ? "bg-[#eef4ff] text-[#1d4ed8]"
                            : "bg-[#f3f4f6] text-[#4b5563]"
                        }`}
                      >
                        {user.googleId ? "Google" : "Email"}
                      </span>
                    </td>
                    <td className="py-3.5 px-3">
                      <button
                        type="button"
                        disabled={busyId === user._id}
                        onClick={() => handleToggleVerified(user)}
                        className={`border-none px-2.5 py-1 rounded text-[10px] font-bold cursor-pointer disabled:opacity-50 ${
                          user.isEmailVerified
                            ? "bg-[#e9f8ef] text-[#18864b]"
                            : "bg-[#fff5f0] text-[#d94b18]"
                        }`}
                      >
                        {user.isEmailVerified ? "Verified" : "Unverified"}
                      </button>
                    </td>
                    <td className="py-3.5 px-3">
                      <span
                        className={`inline-block px-2.5 py-1 rounded text-[10px] font-extrabold uppercase ${
                          user.role === "admin"
                            ? "bg-[#fff0e9] text-[#ff571b]"
                            : "bg-[#f3f4f6] text-[#333]"
                        }`}
                      >
                        {user.role}
                      </span>
                    </td>
                    <td className="py-3.5 px-3 text-right">
                      <div className="inline-flex gap-2">
                        <button
                          type="button"
                          disabled={busyId === user._id}
                          onClick={() => handleToggleRole(user)}
                          className="px-2.5 py-1.5 rounded border border-[#ddd] bg-white text-[11px] font-bold text-[#333] cursor-pointer hover:border-[#ff571b] hover:text-[#ff571b] disabled:opacity-50"
                        >
                          {user.role === "admin" ? "Make Rider" : "Make Admin"}
                        </button>
                        <button
                          type="button"
                          disabled={busyId === user._id}
                          onClick={() => handleDeleteUser(user)}
                          className="px-2.5 py-1.5 rounded border border-[#f5b8b8] bg-[#fdecec] text-[11px] font-bold text-[#b42318] cursor-pointer hover:bg-[#dc2626] hover:text-white disabled:opacity-50"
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
      </main>
    </div>
  );
}
