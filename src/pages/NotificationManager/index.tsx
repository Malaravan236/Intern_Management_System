import React, { useEffect, useState } from "react";
import { Bell, RefreshCcw, Loader2 } from "lucide-react";

const API_BASE =
  (import.meta as any).env?.VITE_API_BASE_URL?.replace(/\/$/, "") ||
  "http://127.0.0.1:8000/api";

type NotificationItem = {
  id: number | string;
  title: string;
  message: string;
  target_type: "all" | "specific";
  target_users: number[];
  created_by: number | string;
  created_at: string;
};

function mapNotification(item: any): NotificationItem {
  return {
    id: item?.id ?? "",
    title: item?.title ?? "Notification",
    message: item?.message ?? "",
    target_type: item?.target_type ?? "all",
    target_users: Array.isArray(item?.target_users) ? item.target_users : [],
    created_by: item?.created_by ?? "",
    created_at: item?.created_at ?? "",
  };
}

const NotificationsPage: React.FC = () => {
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchNotifications = async () => {
    setLoading(true);
    setError("");

    try {
      const token = localStorage.getItem("access_token");

      if (!token) {
        setItems([]);
        setError("Please login to view notifications.");
        return;
      }

      const res = await fetch(`${API_BASE}/notifications/`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!res.ok) {
        if (res.status === 401) {
          setError("Session expired. Please login again.");
        } else {
          setError("Failed to load notifications.");
        }
        setItems([]);
        return;
      }

      const data = await res.json();
      const list = Array.isArray(data) ? data : data?.results ?? [];

setItems(
  list
    .map(mapNotification)
    .sort((a: NotificationItem, b: NotificationItem) => {
      const A = a.created_at ? new Date(a.created_at).getTime() : 0;
      const B = b.created_at ? new Date(b.created_at).getTime() : 0;
      return B - A;
    })
);
    } catch (e) {
      console.error(e);
      setError("Network error. Please try again.");
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  const formatDate = (iso: string) => {
    if (!iso) return "N/A";

    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "N/A";

    return `${d.toLocaleDateString()} • ${d.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    })}`;
  };

  const getTargetLabel = (item: NotificationItem) => {
    if (item.target_type === "all") return "All Users";
    return item.target_users?.length > 0
      ? `Specific Users (${item.target_users.length})`
      : "Specific Users";
  };

  return (
    <div className="max-w-3xl mx-auto pt-24 pb-16 px-4">
      <div className="flex items-center justify-between mb-6 gap-4">
        <div>
          <h1 className="text-2xl font-bold text-emerald-800 flex items-center gap-2">
            <Bell className="h-6 w-6" />
            Notifications
          </h1>
          <p className="text-gray-600 text-sm mt-1">
            Admin announcements and updates will appear here.
          </p>
        </div>

        <button
          onClick={fetchNotifications}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-60"
        >
          {loading ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            <RefreshCcw size={16} />
          )}
          Refresh
        </button>
      </div>

      {loading && (
        <div className="bg-white border rounded-xl p-6 text-gray-600 flex items-center gap-2">
          <Loader2 size={18} className="animate-spin text-emerald-600" />
          Loading...
        </div>
      )}

      {!loading && error && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-red-700">
          {error}
        </div>
      )}

      {!loading && !error && items.length === 0 && (
        <div className="bg-white border rounded-xl p-6 text-gray-600">
          No notifications yet.
        </div>
      )}

      {!loading && !error && items.length > 0 && (
        <div className="space-y-4">
          {items.map((n) => (
            <div
              key={String(n.id)}
              className="bg-white border rounded-xl p-5 shadow-sm"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-lg font-semibold text-emerald-800">
                    {n.title}
                  </h3>
                  <p className="text-gray-700 mt-2 whitespace-pre-line">
                    {n.message}
                  </p>
                </div>

                <span className="text-xs text-gray-500 shrink-0">
                  {formatDate(n.created_at)}
                </span>
              </div>

              <div className="mt-3 text-xs text-gray-500">
                Target:{" "}
                <span className="font-medium">{getTargetLabel(n)}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default NotificationsPage;