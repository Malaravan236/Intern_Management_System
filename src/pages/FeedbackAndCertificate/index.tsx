import React, { useEffect, useMemo, useState } from "react";

type Props = {
  applicationId: number;
};

const API_BASE =
  (import.meta as any).env?.VITE_API_BASE_URL?.replace(/\/$/, "") ||
  "http://127.0.0.1:8000/api";

const FILE_BASE =
  (import.meta as any).env?.VITE_FILE_BASE_URL?.replace(/\/$/, "") ||
  "http://127.0.0.1:8000";

export default function FeedbackAndCertificate({ applicationId }: Props) {
  const [rating, setRating] = useState<number>(5);
  const [comment, setComment] = useState<string>("");

  const [loading, setLoading] = useState<boolean>(false);
  const [checkingCertificate, setCheckingCertificate] = useState<boolean>(true);

  const [msg, setMsg] = useState<string>("");
  const [err, setErr] = useState<string>("");

  const [pdfPath, setPdfPath] = useState<string | null>(null);
  const [verifyToken, setVerifyToken] = useState<string | null>(null);
  const [alreadySubmitted, setAlreadySubmitted] = useState<boolean>(false);

  const accessToken = useMemo(() => localStorage.getItem("access_token"), []);

  const buildFileUrl = (path: string | null) => {
    if (!path) return null;
    if (path.startsWith("http://") || path.startsWith("https://")) return path;
    return `${FILE_BASE}${path.startsWith("/") ? path : `/${path}`}`;
  };

  useEffect(() => {
    const fetchCertificateIfExists = async () => {
      setErr("");
      setMsg("");
      setCheckingCertificate(true);

      const token = localStorage.getItem("access_token");
      if (!token) {
        setErr("Please login again.");
        setCheckingCertificate(false);
        return;
      }

      try {
        const res = await fetch(`${API_BASE}/certificates/my/${applicationId}/`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (res.status === 404) {
          setCheckingCertificate(false);
          return;
        }

        if (res.status === 401) {
          setErr("Session expired. Please login again.");
          setCheckingCertificate(false);
          return;
        }

        let data: any = null;
        try {
          data = await res.json();
        } catch {
          data = null;
        }

        if (res.ok && data) {
          const pdf =
            data?.pdf ??
            data?.certificate?.pdf ??
            data?.certificate_pdf ??
            null;

          const tokenValue =
            data?.verify_token ??
            data?.certificate?.verify_token ??
            null;

          if (pdf) {
            setPdfPath(pdf);
            setVerifyToken(tokenValue);
            setAlreadySubmitted(true);
            setMsg("Certificate is already available.");
          }
        } else if (!res.ok && data?.detail) {
          setErr(String(data.detail));
        }
      } catch (e) {
        console.error(e);
        setErr("Unable to check certificate status.");
      } finally {
        setCheckingCertificate(false);
      }
    };

    fetchCertificateIfExists();
  }, [applicationId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    setErr("");
    setMsg("");

    const token = localStorage.getItem("access_token");
    if (!token) {
      setErr("Please login again.");
      return;
    }

    if (rating < 1 || rating > 5) {
      setErr("Rating must be between 1 and 5.");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch(`${API_BASE}/feedback/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          application_id: applicationId,
          rating,
          comment,
        }),
      });

      let data: any = null;
      try {
        data = await res.json();
      } catch {
        data = null;
      }

      if (!res.ok) {
        const message =
          data?.detail ||
          data?.internship ||
          data?.message ||
          "Failed to submit feedback. Please try again.";

        setErr(typeof message === "string" ? message : JSON.stringify(message));

        if (
          typeof data?.detail === "string" &&
          data.detail.toLowerCase().includes("already")
        ) {
          setAlreadySubmitted(true);
        }
        return;
      }

      setMsg(data?.message || "Feedback submitted successfully!");
      setAlreadySubmitted(true);

      const cert = data?.certificate ?? data;

      const pdf =
        cert?.pdf ??
        cert?.certificate_pdf ??
        null;

      const tokenValue =
        cert?.verify_token ??
        null;

      if (pdf) setPdfPath(pdf);
      if (tokenValue) setVerifyToken(tokenValue);
    } catch (e) {
      console.error(e);
      setErr("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const downloadUrl = buildFileUrl(pdfPath);
  const verifyUrl = verifyToken
    ? `${FILE_BASE}/api/certificates/verify/${verifyToken}/`
    : null;

  return (
    <div style={{ maxWidth: 900, margin: "0 auto", padding: 24 }}>
      <h1 style={{ fontSize: 32, fontWeight: 800, marginBottom: 10 }}>
        Submit Feedback & Get Certificate
      </h1>

      {checkingCertificate && (
        <div
          style={{
            background: "#eff6ff",
            color: "#1d4ed8",
            padding: 14,
            borderRadius: 10,
            marginBottom: 16,
          }}
        >
          Checking certificate status...
        </div>
      )}

      {alreadySubmitted && (
        <div
          style={{
            background: "#fdecec",
            color: "#b42318",
            padding: 14,
            borderRadius: 10,
            marginBottom: 16,
          }}
        >
          Feedback already submitted.
        </div>
      )}

      {msg && (
        <div
          style={{
            background: "#eaffea",
            color: "#1a7f37",
            padding: 14,
            borderRadius: 10,
            marginBottom: 16,
          }}
        >
          {msg}
        </div>
      )}

      {err && (
        <div
          style={{
            background: "#fdecec",
            color: "#b42318",
            padding: 14,
            borderRadius: 10,
            marginBottom: 16,
          }}
        >
          {err}
        </div>
      )}

      {downloadUrl && (
        <div
          style={{
            border: "1px solid #e5e7eb",
            borderRadius: 12,
            padding: 16,
            marginBottom: 18,
          }}
        >
          <h3 style={{ margin: 0, marginBottom: 10, fontWeight: 800 }}>
            🎉 Your certificate is ready
          </h3>

          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            <a
              href={downloadUrl}
              target="_blank"
              rel="noreferrer"
              style={{
                background: "#059669",
                color: "white",
                padding: "10px 14px",
                borderRadius: 10,
                textDecoration: "none",
                fontWeight: 700,
              }}
            >
              Download / View PDF
            </a>

            {verifyUrl && (
              <a
                href={verifyUrl}
                target="_blank"
                rel="noreferrer"
                style={{
                  background: "#0ea5e9",
                  color: "white",
                  padding: "10px 14px",
                  borderRadius: 10,
                  textDecoration: "none",
                  fontWeight: 700,
                }}
              >
                Verify Certificate
              </a>
            )}
          </div>

          <p style={{ marginTop: 10, color: "#6b7280" }}>
            Note: If the PDF doesn’t open, ensure Django media files are served
            properly.
          </p>
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <label style={{ fontWeight: 700 }}>Rating (1-5)</label>
        <select
          value={rating}
          onChange={(e) => setRating(Number(e.target.value))}
          style={{
            width: "100%",
            padding: 12,
            marginTop: 6,
            borderRadius: 10,
            border: "1px solid #e5e7eb",
            marginBottom: 16,
          }}
          disabled={loading || !!pdfPath || checkingCertificate}
        >
          {[1, 2, 3, 4, 5].map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>

        <label style={{ fontWeight: 700 }}>Comment</label>
        <textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Write your feedback..."
          style={{
            width: "100%",
            minHeight: 110,
            padding: 12,
            marginTop: 6,
            borderRadius: 10,
            border: "1px solid #e5e7eb",
            marginBottom: 16,
          }}
          disabled={loading || !!pdfPath || checkingCertificate}
        />

        <button
          type="submit"
          disabled={loading || !!pdfPath || checkingCertificate}
          style={{
            width: "100%",
            padding: 14,
            borderRadius: 12,
            border: "none",
            background: loading || pdfPath || checkingCertificate ? "#9ca3af" : "#059669",
            color: "white",
            fontWeight: 800,
            fontSize: 18,
            cursor: loading || pdfPath || checkingCertificate ? "not-allowed" : "pointer",
          }}
        >
          {loading ? "Submitting..." : "Submit Feedback"}
        </button>
      </form>

      <div style={{ marginTop: 14, color: "#6b7280", fontSize: 13 }}>
        Application ID: {applicationId} {accessToken ? "✅ token found" : "❌ token missing"}
      </div>
    </div>
  );
}