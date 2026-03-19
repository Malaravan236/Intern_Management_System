import { useEffect, useMemo, useState } from "react";
import {
  User,
  Mail,
  FileText,
  ChevronDown,
  ChevronUp,
  Search,
  Loader2,
  Briefcase,
  Clock as PendingIcon,
  Check as CompletedIcon,
  X as NotCompletedIcon,
  Edit,
  Save,
  X,
  Star,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

const API_BASE =
  (import.meta as any).env?.VITE_API_BASE_URL?.replace(/\/$/, "") ||
  "http://127.0.0.1:8000/api";

type InternshipStatus = "not started" | "ongoing" | "completed" | "terminated";
type AssignmentStatus = "pending" | "in progress" | "completed" | "overdue";

interface InternshipApplication {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  college: string;
  course: string;
  graduationYear: string;
  internshipTitle: string;
  startDate: string;
  endDate: string;
  mentor: string;
  internshipStatus: InternshipStatus;
  status: string;
  completionDate?: string;
  performanceRating?: number;
  notes?: string;
  internshipId: string;
  duration: string;
  submittedAt: string;
  statusUpdatedAt: string;
  studentId: string;
}

interface WorkAssignment {
  id?: string;
  studentId: string;
  internshipId: string;
  title: string;
  description: string;
  dueDate: string;
  status: AssignmentStatus;
  assignedDate: string;
  completedDate?: string;
  notes?: string;
}

function mapApplication(raw: any): InternshipApplication {
  return {
    id: String(raw?.id ?? ""),
    fullName: raw?.full_name ?? raw?.fullName ?? raw?.name ?? "",
    email: raw?.email ?? "",
    phone: raw?.phone ?? "",
    college: raw?.college ?? "",
    course: raw?.course ?? "",
    graduationYear: String(raw?.graduation_year ?? raw?.graduationYear ?? ""),
    internshipTitle:
      raw?.internship_title ??
      raw?.internshipTitle ??
      raw?.internship_name ??
      raw?.title ??
      "",
    startDate: raw?.start_date ?? raw?.startDate ?? "",
    endDate: raw?.end_date ?? raw?.endDate ?? "",
    mentor: raw?.mentor ?? "",
    internshipStatus:
      (raw?.internship_status ?? raw?.internshipStatus ?? "not started") as InternshipStatus,
    status: raw?.status ?? "",
    completionDate: raw?.completion_date ?? raw?.completionDate ?? "",
    performanceRating:
      raw?.performance_rating ?? raw?.performanceRating ?? undefined,
    notes: raw?.notes ?? "",
    internshipId: String(raw?.internship ?? raw?.internshipId ?? ""),
    duration: raw?.duration ?? "",
    submittedAt: raw?.submitted_at ?? raw?.submittedAt ?? "",
    statusUpdatedAt: raw?.status_updated_at ?? raw?.statusUpdatedAt ?? "",
    studentId: String(raw?.student ?? raw?.studentId ?? raw?.user ?? ""),
  };
}

function mapAssignment(raw: any): WorkAssignment {
  return {
    id: raw?.id ? String(raw.id) : undefined,
    studentId: String(raw?.student ?? raw?.studentId ?? ""),
    internshipId: String(raw?.internship ?? raw?.internshipId ?? ""),
    title: raw?.title ?? "",
    description: raw?.description ?? "",
    dueDate: raw?.due_date ?? raw?.dueDate ?? "",
    status: (raw?.status ?? "pending") as AssignmentStatus,
    assignedDate: raw?.assigned_date ?? raw?.assignedDate ?? "",
    completedDate: raw?.completed_date ?? raw?.completedDate ?? "",
    notes: raw?.notes ?? "",
  };
}

export default function InternshipStudentManagement() {
  const [applications, setApplications] = useState<InternshipApplication[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedApplication, setExpandedApplication] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<
    "all" | InternshipStatus
  >("all");
  const [editingApplication, setEditingApplication] = useState<string | null>(null);
  const navigate = useNavigate();

  const [editForm, setEditForm] = useState<{
    mentor?: string;
    performanceRating?: number;
    notes?: string;
    internshipStatus?: InternshipStatus;
  }>({});

  const [showWorkAssignmentModal, setShowWorkAssignmentModal] = useState<boolean>(false);
  const [currentStudentId, setCurrentStudentId] = useState<string>("");
  const [currentInternshipId, setCurrentInternshipId] = useState<string>("");
  const [currentInternshipTitle, setCurrentInternshipTitle] = useState<string>("");
  const [workAssignments, setWorkAssignments] = useState<WorkAssignment[]>([]);
  const [currentAssignment, setCurrentAssignment] = useState<WorkAssignment | null>(null);
  const [assignmentLoading, setAssignmentLoading] = useState<boolean>(false);

  const token = useMemo(() => localStorage.getItem("access_token"), []);

  const authHeaders = (json = true) =>
    ({
      ...(json ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    } as Record<string, string>);

  const fetchApplications = async () => {
    setLoading(true);
    setError(null);

    if (!token) {
      setError("Please login again.");
      setLoading(false);
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/applications/?status=accepted`, {
        headers: authHeaders(false),
      });

      if (!res.ok) {
        throw new Error("Failed to load applications");
      }

      const data = await res.json();
      const list = Array.isArray(data) ? data : data?.results ?? [];
      const mapped = list.map(mapApplication);

      const filtered =
        statusFilter === "all"
          ? mapped
          : mapped.filter((app: InternshipApplication) => app.internshipStatus === statusFilter);

      setApplications(filtered);
    } catch (err) {
      console.error("Error fetching applications:", err);
      setError("Failed to load application data. Please try again later.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchApplications();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter]);

  const fetchWorkAssignments = async (studentId: string, internshipId: string) => {
    if (!token) return;

    setAssignmentLoading(true);
    try {
      const res = await fetch(
        `${API_BASE}/work-assignments/?student=${studentId}&internship=${internshipId}`,
        {
          headers: authHeaders(false),
        }
      );

      if (!res.ok) {
        throw new Error("Failed to load work assignments");
      }

      const data = await res.json();
      const list = Array.isArray(data) ? data : data?.results ?? [];
      setWorkAssignments(list.map(mapAssignment));
    } catch (err) {
      console.error("Error fetching work assignments:", err);
      alert("Failed to load work assignments");
      setWorkAssignments([]);
    } finally {
      setAssignmentLoading(false);
    }
  };

  const openWorkAssignmentModal = (
    studentId: string,
    internshipId: string,
    internshipTitle: string
  ) => {
    setCurrentStudentId(studentId);
    setCurrentInternshipId(internshipId);
    setCurrentInternshipTitle(internshipTitle);
    setCurrentAssignment(null);
    setShowWorkAssignmentModal(true);
    fetchWorkAssignments(studentId, internshipId);
  };

  const saveWorkAssignment = async () => {
    if (!currentAssignment || !token) return;

    try {
      setAssignmentLoading(true);

      const payload = {
        student: currentStudentId,
        internship: currentInternshipId,
        title: currentAssignment.title,
        description: currentAssignment.description,
        due_date: currentAssignment.dueDate,
        status: currentAssignment.status,
        assigned_date: currentAssignment.assignedDate || new Date().toISOString(),
        completed_date: currentAssignment.completedDate || "",
        notes: currentAssignment.notes || "",
      };

      if (currentAssignment.id) {
        const res = await fetch(
          `${API_BASE}/work-assignments/${currentAssignment.id}/`,
          {
            method: "PATCH",
            headers: authHeaders(),
            body: JSON.stringify(payload),
          }
        );

        if (!res.ok) throw new Error("Failed to update work assignment");
      } else {
        const res = await fetch(`${API_BASE}/work-assignments/`, {
          method: "POST",
          headers: authHeaders(),
          body: JSON.stringify(payload),
        });

        if (!res.ok) throw new Error("Failed to create work assignment");
      }

      await fetchWorkAssignments(currentStudentId, currentInternshipId);
      setCurrentAssignment(null);
    } catch (err) {
      console.error("Error saving work assignment:", err);
      alert("Failed to save work assignment");
    } finally {
      setAssignmentLoading(false);
    }
  };

  const deleteWorkAssignment = async (id: string) => {
    if (!confirm("Are you sure you want to delete this assignment?") || !token) return;

    try {
      setAssignmentLoading(true);

      const res = await fetch(`${API_BASE}/work-assignments/${id}/`, {
        method: "DELETE",
        headers: authHeaders(false),
      });

      if (!res.ok) throw new Error("Failed to delete work assignment");

      setWorkAssignments((prev) => prev.filter((a) => a.id !== id));
    } catch (err) {
      console.error("Error deleting work assignment:", err);
      alert("Failed to delete work assignment");
    } finally {
      setAssignmentLoading(false);
    }
  };

  const startEditing = (applicationId: string) => {
    const application = applications.find((app) => app.id === applicationId);
    if (application) {
      setEditingApplication(applicationId);
      setEditForm({
        mentor: application.mentor,
        performanceRating: application.performanceRating,
        notes: application.notes,
        internshipStatus: application.internshipStatus,
      });
    }
  };

  const cancelEditing = () => {
    setEditingApplication(null);
    setEditForm({});
  };

  const saveEditing = async (applicationId: string) => {
    if (!token) return;

    setProcessingId(applicationId);

    try {
      const updates: Record<string, any> = {};

      if (editForm.mentor !== undefined) updates.mentor = editForm.mentor;
      if (editForm.performanceRating !== undefined)
        updates.performance_rating = editForm.performanceRating;
      if (editForm.notes !== undefined) updates.notes = editForm.notes;
      if (editForm.internshipStatus !== undefined) {
        updates.internship_status = editForm.internshipStatus;
        if (
          editForm.internshipStatus === "completed" ||
          editForm.internshipStatus === "terminated"
        ) {
          updates.completion_date = new Date().toISOString();
        }
      }

      const res = await fetch(`${API_BASE}/applications/${applicationId}/`, {
        method: "PATCH",
        headers: authHeaders(),
        body: JSON.stringify(updates),
      });

      if (!res.ok) throw new Error("Failed to update application");

      setApplications((prev) =>
        prev.map((app) =>
          app.id === applicationId
            ? {
                ...app,
                mentor:
                  editForm.mentor !== undefined ? editForm.mentor : app.mentor,
                performanceRating:
                  editForm.performanceRating !== undefined
                    ? editForm.performanceRating
                    : app.performanceRating,
                notes: editForm.notes !== undefined ? editForm.notes : app.notes,
                internshipStatus:
                  editForm.internshipStatus !== undefined
                    ? editForm.internshipStatus
                    : app.internshipStatus,
                completionDate:
                  editForm.internshipStatus === "completed" ||
                  editForm.internshipStatus === "terminated"
                    ? new Date().toISOString()
                    : app.completionDate,
              }
            : app
        )
      );

      setEditingApplication(null);
      setEditForm({});
    } catch (err) {
      console.error("Error updating application details:", err);
      alert("Failed to save changes. Please try again.");
    } finally {
      setProcessingId(null);
    }
  };

  const filteredApplications = applications.filter((application) => {
    if (!searchTerm) return true;
    const searchLower = searchTerm.toLowerCase();
    return (
      application.fullName?.toLowerCase().includes(searchLower) ||
      application.email?.toLowerCase().includes(searchLower) ||
      application.internshipTitle?.toLowerCase().includes(searchLower) ||
      application.college?.toLowerCase().includes(searchLower) ||
      application.mentor?.toLowerCase().includes(searchLower)
    );
  });

  const formatDate = (dateString?: string | Date) => {
    if (!dateString) return "Not set";
    const date = new Date(dateString);
    if (Number.isNaN(date.getTime())) return "Not set";
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const renderStarRating = (
    rating: number | undefined,
    editable: boolean,
    onChange?: (rating: number) => void
  ) => {
    return (
      <div className="flex items-center">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            size={20}
            onClick={() => editable && onChange && onChange(star)}
            className={`cursor-pointer ${
              (rating || 0) >= star
                ? "text-yellow-400 fill-yellow-400"
                : "text-gray-300"
            }`}
          />
        ))}
        <span className="ml-2 text-sm text-gray-600">{rating || 0}/5</span>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 size={40} className="animate-spin text-emerald-600" />
        <span className="ml-2 text-gray-600 text-lg">Loading applications...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-lg text-center">
        <p>{error}</p>
        <button
          onClick={() => window.location.reload()}
          className="mt-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
        >
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 mt-16">
        <h1 className="text-2xl text-emerald-800 mb-4 md:mb-0">
          Internship Applications
        </h1>

        <div className="flex flex-col md:flex-row gap-4 w-full md:w-auto">
          <div className="relative">
            <input
              type="text"
              placeholder="Search applications..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg w-full"
            />
            <Search
              size={18}
              className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(
                e.target.value as "all" | InternshipStatus
              )
            }
            className="px-4 py-2 border border-gray-300 rounded-lg bg-white"
          >
            <option value="all">All Applications</option>
            <option value="not started">Not Started</option>
            <option value="ongoing">Ongoing</option>
            <option value="completed">Completed</option>
            <option value="terminated">Terminated</option>
          </select>
        </div>
      </div>

      {filteredApplications.length === 0 ? (
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-8 text-center">
          <p className="text-gray-600">No applications found.</p>
        </div>
      ) : (
        <div className="bg-white shadow rounded-lg overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Student
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Internship
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Mentor
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Internship Status
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody className="bg-white divide-y divide-gray-200">
              {filteredApplications.map((application) => (
                <FragmentRow
                  key={application.id}
                  application={application}
                  expandedApplication={expandedApplication}
                  setExpandedApplication={setExpandedApplication}
                  editingApplication={editingApplication}
                  startEditing={startEditing}
                  cancelEditing={cancelEditing}
                  saveEditing={saveEditing}
                  processingId={processingId}
                  editForm={editForm}
                  setEditForm={setEditForm}
                  formatDate={formatDate}
                  renderStarRating={renderStarRating}
                  navigate={navigate}
                  openWorkAssignmentModal={openWorkAssignmentModal}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showWorkAssignmentModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-center mb-4">
                <div>
                  <h2 className="text-xl font-bold text-emerald-800">
                    Work Assignments for{" "}
                    {
                      applications.find(
                        (a) =>
                          a.studentId === currentStudentId &&
                          a.internshipId === currentInternshipId
                      )?.fullName
                    }
                  </h2>
                  <p className="text-sm text-gray-600 mt-1">
                    Internship: {currentInternshipTitle}
                  </p>
                </div>
                <button
                  onClick={() => setShowWorkAssignmentModal(false)}
                  className="text-gray-500 hover:text-gray-700"
                >
                  <X size={24} />
                </button>
              </div>

              <div className="bg-gray-50 p-4 rounded-lg mb-6">
                <h3 className="font-medium mb-3">
                  {currentAssignment ? "Edit Assignment" : "Add New Assignment"}
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm text-gray-500 mb-1">Title</label>
                    <input
                      type="text"
                      value={currentAssignment?.title || ""}
                      onChange={(e) =>
                        setCurrentAssignment({
                          ...(currentAssignment || {
                            studentId: currentStudentId,
                            internshipId: currentInternshipId,
                            title: "",
                            description: "",
                            dueDate: "",
                            status: "pending",
                            assignedDate: new Date().toISOString(),
                            notes: "",
                          }),
                          title: e.target.value,
                        })
                      }
                      className="w-full p-2 border border-gray-300 rounded"
                      placeholder="Assignment title"
                    />
                  </div>

                  <div>
                    <label className="block text-sm text-gray-500 mb-1">Due Date</label>
                    <input
                      type="date"
                      value={currentAssignment?.dueDate || ""}
                      onChange={(e) =>
                        setCurrentAssignment({
                          ...(currentAssignment || {
                            studentId: currentStudentId,
                            internshipId: currentInternshipId,
                            title: "",
                            description: "",
                            dueDate: "",
                            status: "pending",
                            assignedDate: new Date().toISOString(),
                            notes: "",
                          }),
                          dueDate: e.target.value,
                        })
                      }
                      className="w-full p-2 border border-gray-300 rounded"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-sm text-gray-500 mb-1">
                      Description
                    </label>
                    <textarea
                      value={currentAssignment?.description || ""}
                      onChange={(e) =>
                        setCurrentAssignment({
                          ...(currentAssignment || {
                            studentId: currentStudentId,
                            internshipId: currentInternshipId,
                            title: "",
                            description: "",
                            dueDate: "",
                            status: "pending",
                            assignedDate: new Date().toISOString(),
                            notes: "",
                          }),
                          description: e.target.value,
                        })
                      }
                      className="w-full p-2 border border-gray-300 rounded"
                      rows={3}
                      placeholder="Detailed description of the assignment"
                    />
                  </div>

                  <div>
                    <label className="block text-sm text-gray-500 mb-1">Status</label>
                    <select
                      value={currentAssignment?.status || "pending"}
                      onChange={(e) =>
                        setCurrentAssignment({
                          ...(currentAssignment || {
                            studentId: currentStudentId,
                            internshipId: currentInternshipId,
                            title: "",
                            description: "",
                            dueDate: "",
                            status: "pending",
                            assignedDate: new Date().toISOString(),
                            notes: "",
                          }),
                          status: e.target.value as AssignmentStatus,
                        })
                      }
                      className="w-full p-2 border border-gray-300 rounded"
                    >
                      <option value="pending">Pending</option>
                      <option value="in progress">In Progress</option>
                      <option value="completed">Completed</option>
                      <option value="overdue">Overdue</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm text-gray-500 mb-1">Notes</label>
                    <input
                      type="text"
                      value={currentAssignment?.notes || ""}
                      onChange={(e) =>
                        setCurrentAssignment({
                          ...(currentAssignment || {
                            studentId: currentStudentId,
                            internshipId: currentInternshipId,
                            title: "",
                            description: "",
                            dueDate: "",
                            status: "pending",
                            assignedDate: new Date().toISOString(),
                            notes: "",
                          }),
                          notes: e.target.value,
                        })
                      }
                      className="w-full p-2 border border-gray-300 rounded"
                      placeholder="Additional notes"
                    />
                  </div>
                </div>

                <div className="flex justify-end space-x-2 mt-4">
                  {currentAssignment && (
                    <button
                      onClick={() => setCurrentAssignment(null)}
                      className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded"
                    >
                      Cancel
                    </button>
                  )}
                  <button
                    onClick={saveWorkAssignment}
                    disabled={assignmentLoading || !currentAssignment?.title}
                    className="px-4 py-2 bg-emerald-600 text-white rounded hover:bg-emerald-700 disabled:bg-emerald-300"
                  >
                    {assignmentLoading ? (
                      <Loader2 size={18} className="animate-spin mx-4" />
                    ) : currentAssignment?.id ? (
                      "Update Assignment"
                    ) : (
                      "Add Assignment"
                    )}
                  </button>
                </div>
              </div>

              <div>
                <h3 className="font-medium mb-3">Current Assignments</h3>
                {assignmentLoading && !workAssignments.length ? (
                  <div className="flex justify-center py-8">
                    <Loader2 size={24} className="animate-spin text-emerald-600" />
                  </div>
                ) : workAssignments.length === 0 ? (
                  <div className="bg-gray-50 p-4 rounded-lg text-center text-gray-500">
                    No work assignments found for this internship.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {workAssignments.map((assignment) => (
                      <div
                        key={assignment.id}
                        className="bg-white border border-gray-200 rounded-lg p-4"
                      >
                        <div className="flex justify-between items-start">
                          <div>
                            <h4 className="font-medium">{assignment.title}</h4>
                            <p className="text-sm text-gray-600 mt-1">
                              {assignment.description}
                            </p>
                            <div className="flex flex-wrap gap-4 mt-2">
                              <span className="text-sm">
                                <span className="text-gray-500">Due:</span>{" "}
                                {formatDate(assignment.dueDate)}
                              </span>
                              <span className="text-sm">
                                <span className="text-gray-500">Status:</span>
                                <span
                                  className={`ml-1 ${
                                    assignment.status === "completed"
                                      ? "text-green-600"
                                      : assignment.status === "overdue"
                                      ? "text-red-600"
                                      : "text-yellow-600"
                                  }`}
                                >
                                  {assignment.status}
                                </span>
                              </span>
                              {assignment.completedDate && (
                                <span className="text-sm">
                                  <span className="text-gray-500">Completed:</span>{" "}
                                  {formatDate(assignment.completedDate)}
                                </span>
                              )}
                            </div>
                            {assignment.notes && (
                              <p className="text-sm text-gray-500 mt-2">
                                <span className="font-medium">Notes:</span>{" "}
                                {assignment.notes}
                              </p>
                            )}
                          </div>
                          <div className="flex space-x-2">
                            <button
                              onClick={() => setCurrentAssignment(assignment)}
                              className="text-blue-600 hover:text-blue-800"
                            >
                              <Edit size={18} />
                            </button>
                            <button
                              onClick={() => assignment.id && deleteWorkAssignment(assignment.id)}
                              className="text-red-600 hover:text-red-800"
                            >
                              <X size={18} />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function FragmentRow({
  application,
  expandedApplication,
  setExpandedApplication,
  editingApplication,
  startEditing,
  cancelEditing,
  saveEditing,
  processingId,
  editForm,
  setEditForm,
  formatDate,
  renderStarRating,
  navigate,
  openWorkAssignmentModal,
}: {
  application: InternshipApplication;
  expandedApplication: string | null;
  setExpandedApplication: React.Dispatch<React.SetStateAction<string | null>>;
  editingApplication: string | null;
  startEditing: (id: string) => void;
  cancelEditing: () => void;
  saveEditing: (id: string) => void;
  processingId: string | null;
  editForm: {
    mentor?: string;
    performanceRating?: number;
    notes?: string;
    internshipStatus?: InternshipStatus;
  };
  setEditForm: React.Dispatch<
    React.SetStateAction<{
      mentor?: string;
      performanceRating?: number;
      notes?: string;
      internshipStatus?: InternshipStatus;
    }>
  >;
  formatDate: (dateString?: string | Date) => string;
  renderStarRating: (
    rating: number | undefined,
    editable: boolean,
    onChange?: (rating: number) => void
  ) => JSX.Element;
  navigate: ReturnType<typeof useNavigate>;
  openWorkAssignmentModal: (
    studentId: string,
    internshipId: string,
    internshipTitle: string
  ) => void;
}) {
  return (
    <>
      <tr className="hover:bg-gray-50">
        <td className="px-6 py-4 whitespace-nowrap">
          <div className="flex items-center">
            <div className="flex-shrink-0 h-10 w-10 bg-gray-200 rounded-full flex items-center justify-center">
              <User size={20} className="text-gray-500" />
            </div>
            <div className="ml-4">
              <div className="text-sm font-medium text-gray-900">
                {application.fullName}
              </div>
              <div className="text-sm text-gray-500">{application.college}</div>
            </div>
          </div>
        </td>

        <td className="px-6 py-4">
          <div className="text-sm text-gray-900">{application.internshipTitle}</div>
          <div className="text-sm text-gray-500">
            {formatDate(application.startDate)} - {formatDate(application.endDate)}
          </div>
        </td>

        <td className="px-6 py-4 whitespace-nowrap">
          <div className="text-sm text-gray-900">
            {application.mentor || "Not assigned"}
          </div>
        </td>

        <td className="px-6 py-4 whitespace-nowrap">
          <div className="flex items-center">
            {application.internshipStatus === "not started" ? (
              <>
                <PendingIcon size={16} className="text-gray-500 mr-2" />
                <span className="text-gray-700">Not Started</span>
              </>
            ) : application.internshipStatus === "ongoing" ? (
              <>
                <PendingIcon size={16} className="text-yellow-500 mr-2" />
                <span className="text-yellow-700">Ongoing</span>
              </>
            ) : application.internshipStatus === "completed" ? (
              <>
                <CompletedIcon size={16} className="text-green-500 mr-2" />
                <span className="text-green-700">Completed</span>
              </>
            ) : (
              <>
                <NotCompletedIcon size={16} className="text-red-500 mr-2" />
                <span className="text-red-700">Terminated</span>
              </>
            )}
          </div>
        </td>

        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
          <button
            onClick={() =>
              setExpandedApplication(
                expandedApplication === application.id ? null : application.id
              )
            }
            className="text-emerald-600 hover:text-emerald-900 mr-3"
          >
            {expandedApplication === application.id ? "Hide" : "View"}
            {expandedApplication === application.id ? (
              <ChevronUp size={16} className="inline ml-1" />
            ) : (
              <ChevronDown size={16} className="inline ml-1" />
            )}
          </button>
        </td>
      </tr>

      {expandedApplication === application.id && (
        <tr className="bg-gray-50">
          <td colSpan={5} className="px-6 py-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="col-span-2 space-y-4">
                <div>
                  <h3 className="text-lg font-medium text-gray-900 mb-2">
                    Student Information
                  </h3>
                  <div className="bg-white p-4 rounded-lg border border-gray-200">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <p className="text-sm text-gray-500">Full Name</p>
                        <p className="font-medium">{application.fullName}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500">Email</p>
                        <p className="font-medium">{application.email}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500">Phone</p>
                        <p className="font-medium">{application.phone}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500">College/University</p>
                        <p className="font-medium">{application.college}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500">Course/Program</p>
                        <p className="font-medium">{application.course}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500">Graduation Year</p>
                        <p className="font-medium">{application.graduationYear}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500">Application Submitted</p>
                        <p className="font-medium">{formatDate(application.submittedAt)}</p>
                      </div>
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="text-lg font-medium text-gray-900 mb-2">
                    Internship Details
                  </h3>
                  <div className="bg-white p-4 rounded-lg border border-gray-200">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <p className="text-sm text-gray-500">Title</p>
                        <p className="font-medium">{application.internshipTitle}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500">Start Date</p>
                        <p className="font-medium">{formatDate(application.startDate)}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500">End Date</p>
                        <p className="font-medium">{formatDate(application.endDate)}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500">Duration</p>
                        <p className="font-medium">{application.duration}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500">Status Updated</p>
                        <p className="font-medium">
                          {formatDate(application.statusUpdatedAt)}
                        </p>
                      </div>
                      {application.completionDate && (
                        <div>
                          <p className="text-sm text-gray-500">Completion Date</p>
                          <p className="font-medium">
                            {formatDate(application.completionDate)}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="text-lg font-medium text-gray-900 mb-2">
                    Performance Notes
                  </h3>
                  <div className="bg-white p-4 rounded-lg border border-gray-200">
                    {editingApplication === application.id ? (
                      <textarea
                        value={editForm.notes || ""}
                        onChange={(e) =>
                          setEditForm({ ...editForm, notes: e.target.value })
                        }
                        className="w-full p-2 border border-gray-300 rounded"
                        rows={4}
                        placeholder="Enter performance notes..."
                      />
                    ) : application.notes ? (
                      <p className="whitespace-pre-line">{application.notes}</p>
                    ) : (
                      <p className="text-gray-500 italic">
                        No performance notes recorded
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <h3 className="text-lg font-medium text-gray-900 mb-2">
                    Mentor Information
                  </h3>
                  <div className="bg-white p-4 rounded-lg border border-gray-200">
                    {editingApplication === application.id ? (
                      <div>
                        <label className="block text-sm text-gray-500 mb-1">
                          Mentor Name
                        </label>
                        <input
                          type="text"
                          value={editForm.mentor || ""}
                          onChange={(e) =>
                            setEditForm({ ...editForm, mentor: e.target.value })
                          }
                          className="w-full p-2 border border-gray-300 rounded"
                          placeholder="Enter mentor name"
                        />
                      </div>
                    ) : (
                      <p className="font-medium">
                        {application.mentor || "Not assigned"}
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <h3 className="text-lg font-medium text-gray-900 mb-2">
                    Student Performance Rating
                  </h3>
                  <div className="bg-white p-4 rounded-lg border border-gray-200">
                    {editingApplication === application.id
                      ? renderStarRating(editForm.performanceRating, true, (rating) =>
                          setEditForm({ ...editForm, performanceRating: rating })
                        )
                      : renderStarRating(application.performanceRating, false)}
                  </div>
                </div>

                <div>
                  <div className="flex justify-between items-center mb-2">
                    <h3 className="text-lg font-medium text-gray-900">
                      Internship Status
                    </h3>
                    {editingApplication === application.id ? (
                      <div className="flex space-x-2">
                        <button
                          onClick={() => saveEditing(application.id)}
                          disabled={processingId === application.id}
                          className="text-emerald-600 hover:text-emerald-800"
                        >
                          {processingId === application.id ? (
                            <Loader2 size={18} className="animate-spin" />
                          ) : (
                            <Save size={18} />
                          )}
                        </button>
                        <button
                          onClick={cancelEditing}
                          className="text-red-600 hover:text-red-800"
                        >
                          <X size={18} />
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => startEditing(application.id)}
                        className="text-blue-600 hover:text-blue-800"
                      >
                        <Edit size={18} />
                      </button>
                    )}
                  </div>

                  <div className="bg-white p-4 rounded-lg border border-gray-200">
                    {editingApplication === application.id ? (
                      <select
                        value={editForm.internshipStatus}
                        onChange={(e) =>
                          setEditForm({
                            ...editForm,
                            internshipStatus: e.target.value as InternshipStatus,
                          })
                        }
                        className="w-full p-2 border border-gray-300 rounded"
                      >
                        <option value="not started">Not Started</option>
                        <option value="ongoing">Ongoing</option>
                        <option value="completed">Completed</option>
                        <option value="terminated">Terminated</option>
                      </select>
                    ) : application.internshipStatus === "not started" ? (
                      <div className="flex items-center text-gray-600">
                        <PendingIcon size={20} className="mr-2" />
                        <span className="font-medium">Internship Not Started</span>
                      </div>
                    ) : application.internshipStatus === "ongoing" ? (
                      <div className="flex items-center text-yellow-600">
                        <PendingIcon size={20} className="mr-2" />
                        <span className="font-medium">Internship Ongoing</span>
                      </div>
                    ) : (
                      <div>
                        <div
                          className={`flex items-center ${
                            application.internshipStatus === "completed"
                              ? "text-green-600"
                              : "text-red-600"
                          }`}
                        >
                          {application.internshipStatus === "completed" ? (
                            <CompletedIcon size={20} className="mr-2" />
                          ) : (
                            <NotCompletedIcon size={20} className="mr-2" />
                          )}
                          <span className="font-medium">
                            {application.internshipStatus === "completed"
                              ? "Completed"
                              : "Terminated"}
                          </span>
                        </div>
                        {application.completionDate && (
                          <p className="text-sm text-gray-500 mt-2">
                            Status updated: {formatDate(application.completionDate)}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <div>
                  <h3 className="text-lg font-medium text-gray-900 mb-2">
                    Quick Actions
                  </h3>
                  <div className="bg-white p-4 rounded-lg border border-gray-200 space-y-2">
                    <button
                      onClick={() => (window.location.href = `mailto:${application.email}`)}
                      className="w-full flex items-center justify-start px-3 py-2 text-sm text-blue-600 hover:bg-blue-50 rounded"
                    >
                      <Mail size={16} className="mr-2" />
                      Send Email
                    </button>

                    <button
                      onClick={() => navigate("/adminsidecertificateupload")}
                      className="w-full flex items-center justify-start px-3 py-2 text-sm text-purple-600 hover:bg-purple-50 rounded"
                    >
                      <FileText size={16} className="mr-2" />
                      Generate Certificate
                    </button>

                    <button
                      onClick={() =>
                        openWorkAssignmentModal(
                          application.studentId,
                          application.internshipId,
                          application.internshipTitle
                        )
                      }
                      className="w-full flex items-center justify-start px-3 py-2 text-sm text-emerald-600 hover:bg-emerald-50 rounded"
                    >
                      <Briefcase size={16} className="mr-2" />
                      View Work Assignments ({application.internshipTitle})
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </td>
        </tr>
      )}
    </>
  );
}