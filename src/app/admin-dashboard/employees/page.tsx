"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
    AlertTriangle,
    CalendarClock,
    Camera,
    Check,
    Eye,
    Loader2,
    Pencil,
    Plus,
    Search,
    Trash2,
    UserCheck,
    UserPlus,
    Users,
    X,
} from "lucide-react";
import EmployeeAvatar from "@/components/common/EmployeeAvatar";
import Toast from "@/components/Toast";
import { useModulePermission } from "@/context/ModulePermissionContext";

type RowActionBusy = { recordId: number; kind: "view" | "edit" | "delete" } | null;

type DepartmentApiRow = {
    id: number;
    name: string;
};

type RoleApiRow = {
    id: number;
    department: string;
    name: string;
    status: string;
};

type EmployeeApiListRow = {
    id: number;
    employee_id: string;
    full_name: string;
    designation: string | null;
    department: string | null;
    official_email: string | null;
    employee_status: string;
    profile_photo_url?: string | null;
    created_at: string;
};

type EmployeeRow = {
    recordId: number;
    employeeId: string;
    name: string;
    role: string;
    department: string;
    email: string;
    status: string;
    profilePhotoUrl: string;
    createdAt: string;
};

function mapEmployeeApiRow(row: EmployeeApiListRow): EmployeeRow {
    return {
        recordId: row.id,
        employeeId: row.employee_id,
        name: row.full_name,
        role: row.designation ?? "",
        department: row.department ?? "",
        email: row.official_email ?? "",
        status: row.employee_status,
        profilePhotoUrl: typeof row.profile_photo_url === "string" ? row.profile_photo_url.trim() : "",
        createdAt: row.created_at,
    };
}

const initialFormState = {
    employeeId: "",
    fullName: "",
    gender: "",
    dateOfBirth: "",
    maritalStatus: "",
    bloodGroup: "",
    nationality: "",
    religion: "",
    category: "",

    personalMobileNumber: "",
    officialMobileNumber: "",
    personalEmail: "",
    officialEmail: "",
    currentAddress: "",
    permanentAddress: "",

    parentName: "",
    parentMobileNumber: "",
    parentOccupation: "",
    guardianRelation: "",

    higherEducationQualification: "",
    higherEducationCourseName: "",
    higherEducationInstitution: "",
    higherEducationPassingYear: "",
    higherEducationCgpaOrPercentage: "",
    higherEducationSpecialization: "",

    department: "",
    role: "",
    employeeType: "",
    employmentCategory: "",
    joiningDate: "",
    probationPeriod: "",
    workLocation: "",
    branchName: "",
    reportingManager: "",
    employeeStatus: "Active",

    previousCompanyName: "",
    previousDesignation: "",
    previousSalary: "",
    workExperienceYears: "",
    previousJoiningDate: "",
    previousRelievingDate: "",
    reasonForLeaving: "",
    referencePersonName: "",
    referenceContactNumber: "",

    aadhaarNumber: "",
    panNumber: "",
    passportNumber: "",
    voterIdNumber: "",
    drivingLicenseNumber: "",
    uanNumber: "",
    esicNumber: "",
    pfNumber: "",

    bankName: "",
    bankBranchName: "",
    accountHolderName: "",
    accountNumber: "",
    ifscCode: "",
    upiId: "",
};

type FormField = {
    name: keyof typeof initialFormState;
    label: string;
    type: "text" | "email" | "tel" | "date" | "textarea" | "select" | "department" | "role";
    options?: string[];
    required?: boolean;
    hint?: string;
};

type FormSection = {
    title: string;
    subtitle: string;
    fields: FormField[];
};

const formSections: FormSection[] = [
    {
        title: "Employee Basic Details",
        subtitle: "Employee personal and identity overview.",
        fields: [
            { name: "employeeId", label: "Employee ID", type: "text", required: true },
            { name: "fullName", label: "Full Name", type: "text", required: true },
            { name: "gender", label: "Gender", type: "select", options: ["Male", "Female", "Other"] },
            { name: "dateOfBirth", label: "Date of Birth", type: "date" },
            { name: "maritalStatus", label: "Marital Status", type: "select", options: ["Single", "Married", "Divorced", "Widowed"] },
            { name: "bloodGroup", label: "Blood Group", type: "select", options: ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"] },
            { name: "nationality", label: "Nationality", type: "text" },
            { name: "religion", label: "Religion", type: "text" },
            { name: "category", label: "Category/Caste", type: "text" },
        ],
    },
    {
        title: "Contact Details",
        subtitle: "Personal and official contact numbers, email and address.",
        fields: [
            { name: "personalMobileNumber", label: "Personal Mobile Number", type: "tel", required: true },
            { name: "officialMobileNumber", label: "Official Mobile Number", type: "tel", required: true },
            { name: "personalEmail", label: "Personal Email Address", type: "email", required: true },
            { name: "officialEmail", label: "Official Email Address", type: "email", required: true },
            { name: "currentAddress", label: "Current Address", type: "textarea" },
            { name: "permanentAddress", label: "Permanent Address", type: "textarea" },
        ],
    },
    {
        title: "Parent / Family Details",
        subtitle: "Family contact and guardian information.",
        fields: [
            { name: "parentName", label: "Parent Name", type: "text" },
            { name: "parentMobileNumber", label: "Parent Mobile Number", type: "tel" },
            { name: "parentOccupation", label: "Parent Occupation", type: "text" },
            { name: "guardianRelation", label: "Guardian Relation", type: "text" },
        ],
    },
    {
        title: "Higher Education Details",
        subtitle: "Highest post-secondary qualification, institution and results.",
        fields: [
            {
                name: "higherEducationQualification",
                label: "Highest qualification",
                type: "select",
                options: [
                    "Schooling",
                    "Intermediate",
                    "Diploma",
                    "Graduate",
                    "Post Graduate",
                    "Doctorate",
                    "Professional",
                    "Other",
                ],
            },
            { name: "higherEducationCourseName", label: "Degree / course name", type: "text" },
            { name: "higherEducationInstitution", label: "College / university", type: "text" },
            { name: "higherEducationPassingYear", label: "Year of passing", type: "text" },
            { name: "higherEducationCgpaOrPercentage", label: "Percentage / CGPA", type: "text" },
            { name: "higherEducationSpecialization", label: "Specialization / branch", type: "text" },
        ],
    },
    {
        title: "Job / Company Details",
        subtitle: "Department, role and employment details.",
        fields: [
            { name: "department", label: "Department", type: "department", required: true },
            { name: "role", label: "Designation/Role", type: "role", required: true },
            { name: "employeeType", label: "Employee Type", type: "select", options: ["Full-time", "Part-time", "Contract", "Intern", "Freelancer"] },
            { name: "employmentCategory", label: "Employment Category", type: "select", options: ["Permanent", "Temporary", "Probation", "Consultant"] },
            { name: "joiningDate", label: "Joining Date", type: "date" },
            { name: "probationPeriod", label: "Probation Period", type: "text" },
            { name: "workLocation", label: "Work Location", type: "text" },
            { name: "branchName", label: "Branch Name", type: "text" },
            { name: "reportingManager", label: "Reporting Manager", type: "text" },
            { name: "employeeStatus", label: "Employee Status", type: "select", options: ["Active", "On Leave", "Probation", "Inactive", "Resigned"] },
        ],
    },
    {
        title: "Previous Employment Details",
        subtitle: "Previous company and reference details.",
        fields: [
            { name: "previousCompanyName", label: "Previous Company Name", type: "text" },
            { name: "previousDesignation", label: "Previous Designation", type: "text" },
            { name: "previousSalary", label: "Previous Salary", type: "text" },
            { name: "workExperienceYears", label: "Work Experience (Years)", type: "text" },
            { name: "previousJoiningDate", label: "Joining Date", type: "date" },
            { name: "previousRelievingDate", label: "Relieving Date", type: "date" },
            { name: "reasonForLeaving", label: "Reason for Leaving", type: "textarea" },
            { name: "referencePersonName", label: "Reference Person Name", type: "text" },
            { name: "referenceContactNumber", label: "Reference Contact Number", type: "tel" },
        ],
    },
    {
        title: "Identity & Government Details",
        subtitle: "Government IDs and employee statutory numbers.",
        fields: [
            { name: "aadhaarNumber", label: "Aadhaar Number", type: "text" },
            { name: "panNumber", label: "PAN Number", type: "text" },
            { name: "passportNumber", label: "Passport Number", type: "text" },
            { name: "voterIdNumber", label: "Voter ID Number", type: "text" },
            { name: "drivingLicenseNumber", label: "Driving License Number", type: "text" },
            { name: "uanNumber", label: "UAN Number", type: "text" },
            { name: "esicNumber", label: "ESIC Number", type: "text" },
            { name: "pfNumber", label: "PF Number", type: "text" },
        ],
    },
    {
        title: "Bank Details",
        subtitle: "Salary payment bank account information.",
        fields: [
            { name: "bankName", label: "Bank Name", type: "text" },
            { name: "bankBranchName", label: "Branch Name", type: "text" },
            { name: "accountHolderName", label: "Account Holder Name", type: "text" },
            { name: "accountNumber", label: "Account Number", type: "text" },
            { name: "ifscCode", label: "IFSC Code", type: "text" },
            { name: "upiId", label: "UPI ID", type: "text" },
        ],
    },
];

function EmployeeStatusBadge({ status }: { status: string }) {
    const trimmed = status.trim();
    const isActive = trimmed === "Active";
    const isOnLeave = trimmed === "On Leave";
    const isResigned = trimmed === "Resigned";
    const isInactive = trimmed === "Inactive";
    const tone = isActive
        ? "bg-emerald-50 text-emerald-700 border-emerald-200/70"
        : isOnLeave
            ? "bg-amber-50 text-amber-700 border-amber-200/70"
            : isResigned
                ? "bg-rose-50 text-rose-700 border-rose-200/70"
                : isInactive
                    ? "bg-gray-100 text-[#616161] border-gray-200"
                    : "bg-sky-50 text-sky-700 border-sky-200/70";

    return (
        <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${tone}`}>
            {isActive ? <Check className="h-3 w-3 shrink-0" strokeWidth={2.5} aria-hidden /> : null}
            {trimmed || "—"}
        </span>
    );
}

const INPUT_CLASS =
    "w-full px-3.5 py-2 rounded-[10px] border border-gray-300 bg-white text-sm text-[#1a1a1a] placeholder:text-gray-400 outline-none focus:border-[#0078D4] focus:ring-2 focus:ring-[#0078D4]/15 disabled:cursor-not-allowed disabled:bg-[#F5F5F7] transition-all";

export default function AdminEmployeesPage() {
    const { write: canWrite, delete: canDelete, admin: isAdmin } = useModulePermission();
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [editingRecordId, setEditingRecordId] = useState<number | null>(null);
    const [isViewOnly, setIsViewOnly] = useState(false);
    const [actionBusy, setActionBusy] = useState<RowActionBusy>(null);
    const [employeesData, setEmployeesData] = useState<EmployeeRow[]>([]);
    const [searchQuery, setSearchQuery] = useState("");
    const [statusFilter, setStatusFilter] = useState("All");
    const [formValues, setFormValues] = useState(initialFormState);
    const [departments, setDepartments] = useState<DepartmentApiRow[]>([]);
    const [roles, setRoles] = useState<RoleApiRow[]>([]);
    const [isMetaLoading, setIsMetaLoading] = useState(true);
    const [isEmployeesLoading, setIsEmployeesLoading] = useState(true);
    const [employeesLoadError, setEmployeesLoadError] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [deleteConfirmTarget, setDeleteConfirmTarget] = useState<EmployeeRow | null>(null);
    const [toastState, setToastState] = useState<{ message: string; type: "success" | "error" } | null>(null);
    const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
    const adminPhotoInputRef = useRef<HTMLInputElement | null>(null);

    const handleAdminPhotoChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        event.target.value = "";
        if (!file || editingRecordId === null) return;

        if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
            setToastState({ message: "Only JPG, PNG, or WebP images are allowed.", type: "error" });
            return;
        }
        if (file.size > 10 * 1024 * 1024) {
            setToastState({ message: "Selected image must be smaller than 10 MB.", type: "error" });
            return;
        }

        setIsUploadingPhoto(true);
        try {
            const objectUrl = URL.createObjectURL(file);
            let blob: Blob = file;
            let filename = file.name;
            try {
                const img = await new Promise<HTMLImageElement>((resolve, reject) => {
                    const el = new Image();
                    el.onload = () => resolve(el);
                    el.onerror = () => reject(new Error("Could not read image"));
                    el.src = objectUrl;
                });
                const canvas = document.createElement("canvas");
                canvas.width = 320;
                canvas.height = 320;
                const ctx = canvas.getContext("2d");
                if (ctx) {
                    const minSide = Math.min(img.naturalWidth || img.width, img.naturalHeight || img.height);
                    const sx = Math.max(0, ((img.naturalWidth || img.width) - minSide) / 2);
                    const sy = Math.max(0, ((img.naturalHeight || img.height) - minSide) / 2);
                    ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, 320, 320);
                    const webp = await new Promise<Blob | null>((r) => canvas.toBlob((b) => r(b), "image/webp", 0.85));
                    if (webp && webp.type === "image/webp") {
                        blob = webp;
                        filename = "avatar.webp";
                    } else {
                        const jpg = await new Promise<Blob | null>((r) => canvas.toBlob((b) => r(b), "image/jpeg", 0.85));
                        if (jpg) {
                            blob = jpg;
                            filename = "avatar.jpg";
                        }
                    }
                }
            } finally {
                URL.revokeObjectURL(objectUrl);
            }

            const formData = new FormData();
            formData.append("file", blob, filename);

            const res = await fetch(`/api/admin/employees/${editingRecordId}/photo`, {
                method: "POST",
                body: formData,
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                throw new Error(typeof data.message === "string" ? data.message : "Failed to upload photo");
            }
            const nextUrl = typeof data.profilePhotoUrl === "string" ? data.profilePhotoUrl : "";
            setEmployeesData((prev) =>
                prev.map((e) => (e.recordId === editingRecordId ? { ...e, profilePhotoUrl: nextUrl } : e)),
            );
            setToastState({ message: "Employee profile photo updated.", type: "success" });
        } catch (err) {
            setToastState({
                message: err instanceof Error ? err.message : "Failed to upload photo",
                type: "error",
            });
        } finally {
            setIsUploadingPhoto(false);
        }
    };

    const handleAdminRemovePhoto = async () => {
        if (editingRecordId === null || isUploadingPhoto) return;
        setIsUploadingPhoto(true);
        try {
            const res = await fetch(`/api/admin/employees/${editingRecordId}/photo`, { method: "DELETE" });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                throw new Error(typeof data.message === "string" ? data.message : "Failed to remove photo");
            }
            setEmployeesData((prev) =>
                prev.map((e) => (e.recordId === editingRecordId ? { ...e, profilePhotoUrl: "" } : e)),
            );
            setToastState({ message: "Employee profile photo removed.", type: "success" });
        } catch (err) {
            setToastState({
                message: err instanceof Error ? err.message : "Failed to remove photo",
                type: "error",
            });
        } finally {
            setIsUploadingPhoto(false);
        }
    };

    const filteredRoles = useMemo(
        () => roles.filter((role) => role.department === formValues.department),
        [roles, formValues.department],
    );

    const filteredEmployees = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return employeesData.filter((emp) => {
            if (statusFilter !== "All" && emp.status !== statusFilter) return false;
            if (!q) return true;
            return (
                emp.name.toLowerCase().includes(q) ||
                emp.employeeId.toLowerCase().includes(q) ||
                emp.role.toLowerCase().includes(q) ||
                emp.department.toLowerCase().includes(q) ||
                emp.email.toLowerCase().includes(q)
            );
        });
    }, [employeesData, searchQuery, statusFilter]);

    const employeeStats = useMemo(() => {
        const total = employeesData.length;
        const active = employeesData.filter((e) => e.status === "Active").length;
        const onLeave = employeesData.filter((e) => e.status === "On Leave").length;
        const startOfMonth = new Date();
        startOfMonth.setDate(1);
        startOfMonth.setHours(0, 0, 0, 0);
        const newThisMonth = employeesData.filter((e) => {
            const d = new Date(e.createdAt);
            return !Number.isNaN(d.getTime()) && d >= startOfMonth;
        }).length;
        return [
            { label: "Total Employees", value: String(total), icon: Users, iconTone: "bg-[#0078D4]/10 text-[#0078D4]" },
            { label: "Active", value: String(active), icon: UserCheck, iconTone: "bg-emerald-50 text-emerald-600" },
            { label: "On Leave", value: String(onLeave), icon: CalendarClock, iconTone: "bg-amber-50 text-amber-600" },
            { label: "New This Month", value: String(newThisMonth), icon: UserPlus, iconTone: "bg-[#0078D4]/10 text-[#0078D4]" },
        ];
    }, [employeesData]);

    useEffect(() => {
        let active = true;

        const loadMeta = async () => {
            try {
                const [departmentsResp, rolesResp] = await Promise.all([
                    fetch("/api/admin/departments"),
                    fetch("/api/admin/roles"),
                ]);

                const departmentsData = await departmentsResp.json();
                const rolesData = await rolesResp.json();

                if (!active) return;

                setDepartments(Array.isArray(departmentsData) ? departmentsData : []);
                setRoles(Array.isArray(rolesData) ? rolesData : []);
            } catch (error) {
                console.error("Failed to load metadata", error);
            } finally {
                if (active) {
                    setIsMetaLoading(false);
                }
            }
        };

        void loadMeta();

        return () => {
            active = false;
        };
    }, []);

    useEffect(() => {
        let active = true;

        const loadEmployees = async () => {
            try {
                const response = await fetch("/api/admin/employees", { cache: "no-store" });
                if (!response.ok) {
                    throw new Error("Failed to fetch employees");
                }
                const rows: EmployeeApiListRow[] = await response.json();
                if (!active) return;
                const mapped = Array.isArray(rows) ? rows.map(mapEmployeeApiRow) : [];
                setEmployeesData(mapped);
                setEmployeesLoadError("");
            } catch (error) {
                console.error("Failed to load employees", error);
                if (active) {
                    setEmployeesLoadError("Unable to load employees from the database.");
                    setEmployeesData([]);
                }
            } finally {
                if (active) {
                    setIsEmployeesLoading(false);
                }
            }
        };

        void loadEmployees();

        return () => {
            active = false;
        };
    }, []);

    const handleInputChange = (
        event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>,
    ) => {
        const { name, value } = event.target;

        setFormValues((current) => ({
            ...current,
            [name]: value,
        }));
    };

    const resetForm = () => {
        setFormValues(initialFormState);
    };

    const openAddModal = () => {
        setEditingRecordId(null);
        setIsViewOnly(false);
        resetForm();
        setIsAddModalOpen(true);
    };

    const loadEmployeeIntoModal = async (employee: EmployeeRow, mode: "edit" | "view") => {
        try {
            setActionBusy({ recordId: employee.recordId, kind: mode });
            const response = await fetch(`/api/admin/employees/${employee.recordId}`, { cache: "no-store" });
            const data = await response.json().catch(() => ({}));
            if (!response.ok) {
                throw new Error(typeof data.message === "string" ? data.message : "Failed to load");
            }
            setFormValues({ ...initialFormState, ...(data as Record<string, string>) });
            if (mode === "edit") {
                setEditingRecordId(employee.recordId);
                setIsViewOnly(false);
            } else {
                setEditingRecordId(null);
                setIsViewOnly(true);
            }
            setIsAddModalOpen(true);
        } catch (error) {
            console.error("Error loading employee", error);
            setToastState({
                message: mode === "view" ? "Could not load this employee to view." : "Could not load this employee for editing.",
                type: "error",
            });
        } finally {
            setActionBusy(null);
        }
    };

    const openEditEmployee = (employee: EmployeeRow) => {
        void loadEmployeeIntoModal(employee, "edit");
    };

    const openViewEmployee = (employee: EmployeeRow) => {
        void loadEmployeeIntoModal(employee, "view");
    };

    const confirmDeleteEmployee = async (employee: EmployeeRow) => {
        try {
            setActionBusy({ recordId: employee.recordId, kind: "delete" });
            const response = await fetch(`/api/admin/employees/${employee.recordId}`, { method: "DELETE" });
            if (!response.ok) {
                const data = await response.json().catch(() => ({}));
                throw new Error(typeof data.message === "string" ? data.message : "Delete failed");
            }
            setEmployeesData((current) => current.filter((e) => e.recordId !== employee.recordId));
            setDeleteConfirmTarget(null);
            setToastState({
                message: `Employee ${employee.employeeId} moved to Archived Employee directory.`,
                type: "success",
            });
        } catch (error) {
            console.error("Error deleting employee", error);
            const msg = error instanceof Error ? error.message : "Unable to delete this employee. Please try again.";
            setToastState({ message: msg, type: "error" });
        } finally {
            setActionBusy(null);
        }
    };

    const handleSaveEmployee = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (isViewOnly) return;

        try {
            setIsSubmitting(true);
            const isEdit = editingRecordId !== null;
            const response = await fetch(
                isEdit ? `/api/admin/employees/${editingRecordId}` : "/api/admin/employees",
                {
                    method: isEdit ? "PUT" : "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(formValues),
                },
            );

            const data = await response.json().catch(() => ({}));

            if (response.status === 409) {
                setToastState({
                    message: typeof data.message === "string" ? data.message : "This Employee ID is already in use.",
                    type: "error",
                });
                return;
            }

            if (!response.ok) {
                throw new Error(typeof data.message === "string" ? data.message : "Failed to save employee");
            }

            const saved = data as EmployeeApiListRow;
            if (saved?.id) {
                if (isEdit) {
                    setEmployeesData((current) =>
                        current.map((e) => (e.recordId === editingRecordId ? mapEmployeeApiRow(saved) : e)),
                    );
                } else {
                    setEmployeesData((current) => [mapEmployeeApiRow(saved), ...current]);
                }
            } else {
                const refresh = await fetch("/api/admin/employees", { cache: "no-store" });
                if (refresh.ok) {
                    const rows: EmployeeApiListRow[] = await refresh.json();
                    setEmployeesData(Array.isArray(rows) ? rows.map(mapEmployeeApiRow) : []);
                }
            }

            setToastState({
                message: isEdit ? "Employee updated successfully!" : "Employee created successfully!",
                type: "success",
            });
            closeModal();
        } catch (error) {
            console.error("Error saving employee", error);
            const msg = error instanceof Error ? error.message : "Unable to save employee right now. Please try again.";
            setToastState({ message: msg, type: "error" });
        } finally {
            setIsSubmitting(false);
        }
    };

    const closeModal = () => {
        setEditingRecordId(null);
        setIsViewOnly(false);
        setIsAddModalOpen(false);
        resetForm();
    };

    const renderField = (field: FormField) => {
        const value = formValues[field.name];
        const isSideBySideAddress =
            field.type === "textarea" &&
            (field.name === "currentAddress" || field.name === "permanentAddress");
        const textareaColSpan = field.type === "textarea" && !isSideBySideAddress ? "sm:col-span-2" : "";

        return (
            <div key={field.name} className={textareaColSpan}>
                <label className="mb-1 block text-xs font-semibold text-[#262626]">
                    {field.label}
                    {field.required && <span className="ml-1 text-red-500">*</span>}
                </label>

                {field.type === "textarea" ? (
                    <textarea
                        name={field.name}
                        placeholder={field.label}
                        value={value}
                        onChange={handleInputChange}
                        rows={3}
                        required={field.required}
                        className={`${INPUT_CLASS} resize-none`}
                    />
                ) : field.type === "select" ? (
                    <select
                        name={field.name}
                        value={value}
                        onChange={handleInputChange}
                        className={INPUT_CLASS}
                    >
                        <option value="">{field.label}</option>
                        {field.options?.map((option) => (
                            <option key={option} value={option}>
                                {option}
                            </option>
                        ))}
                    </select>
                ) : field.type === "department" ? (
                    <select
                        name={field.name}
                        value={value}
                        onChange={handleInputChange}
                        disabled={isMetaLoading}
                        required={field.required}
                        className={INPUT_CLASS}
                    >
                        <option value="">{isMetaLoading ? "Loading..." : field.label}</option>
                        {departments.map((department) => (
                            <option key={department.id} value={department.name}>
                                {department.name}
                            </option>
                        ))}
                    </select>
                ) : field.type === "role" ? (
                    <select
                        name={field.name}
                        value={value}
                        onChange={handleInputChange}
                        disabled={isMetaLoading || !formValues.department}
                        required={field.required}
                        className={INPUT_CLASS}
                    >
                        <option value="">
                            {!formValues.department
                                ? "Select Department First"
                                : isMetaLoading
                                    ? "Loading..."
                                    : field.label}
                        </option>
                        {filteredRoles.map((role) => (
                            <option key={role.id} value={role.name}>
                                {role.name}
                            </option>
                        ))}
                    </select>
                ) : (
                    <input
                        type={field.type}
                        name={field.name}
                        placeholder={field.label}
                        value={value}
                        onChange={handleInputChange}
                        required={field.required}
                        disabled={field.name === "employeeId" && editingRecordId !== null}
                        className={INPUT_CLASS}
                    />
                )}

                {field.hint && <p className="mt-1 text-[11px] text-[#616161]">{field.hint}</p>}
            </div>
        );
    };

    return (
        <div className="space-y-3.5 sm:space-y-4">
            {/* Compact Hero Header Banner */}
            <section className="relative overflow-hidden rounded-[14px] bg-[#04163b] text-white px-4 py-3.5 sm:px-5 sm:py-4 shadow-sm">
                <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_85%_20%,rgba(0,120,212,0.32),transparent_60%)]" />
                <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div>
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#0078D4]/25 border border-[#0078D4]/40 text-[#38bdf8] text-[10px] font-medium mb-1.5">
                            HRMS
                        </span>
                        <h2 className="text-lg sm:text-xl font-light text-white tracking-tight">
                            All Employees
                        </h2>
                        <p className="text-xs text-white/75 mt-0.5">
                            Manage employee profiles, department assignments, statutory details, and onboarding records.
                        </p>
                    </div>

                    {(canWrite || isAdmin) && (
                        <button
                            type="button"
                            onClick={openAddModal}
                            disabled={isEmployeesLoading}
                            className="inline-flex items-center justify-center gap-1.5 min-h-[38px] px-4 py-1.5 rounded-full bg-[#0078D4] hover:bg-[#106ebe] active:scale-[0.98] text-xs sm:text-sm font-medium text-white shadow-xs transition-all disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer shrink-0"
                        >
                            <Plus className="w-4 h-4" aria-hidden />
                            <span>Add Employee</span>
                        </button>
                    )}
                </div>
            </section>

            {employeesLoadError ? (
                <div className="rounded-[12px] border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-800">
                    {employeesLoadError}
                </div>
            ) : null}

            {/* KPI Summary Cards */}
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                {employeeStats.map((stat) => {
                    const Icon = stat.icon;
                    return (
                        <div
                            key={stat.label}
                            className="rounded-[12px] border border-gray-200/80 bg-white p-3.5 sm:p-4 shadow-xs flex items-start justify-between gap-3"
                        >
                            <div className="min-w-0">
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    {stat.label}
                                </p>
                                <p className="mt-1 text-2xl sm:text-[26px] font-light tracking-tight text-[#1a1a1a]">
                                    {isEmployeesLoading ? (
                                        <span className="inline-block w-8 h-7 bg-[#F5F5F7] animate-pulse rounded-[6px]" />
                                    ) : (
                                        stat.value
                                    )}
                                </p>
                            </div>
                            <div className={`w-9 h-9 rounded-[10px] flex items-center justify-center shrink-0 ${stat.iconTone}`}>
                                <Icon className="w-4 h-4" aria-hidden />
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Employee Directory Table */}
            <div className="overflow-hidden rounded-[14px] border border-gray-200/80 bg-white shadow-xs">
                <div className="border-b border-gray-100 px-4 py-3 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                    <div>
                        <h3 className="text-base font-normal text-[#1a1a1a] tracking-tight">Employee Directory</h3>
                        <p className="text-[11px] text-[#616161]">
                            {isEmployeesLoading
                                ? "Loading…"
                                : `Showing ${filteredEmployees.length} of ${employeesData.length} employee(s)`}
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <div className="relative flex-1 sm:flex-initial min-w-[210px]">
                            <Search className="w-3.5 h-3.5 text-[#616161] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Search name, ID, role, dept..."
                                className="w-full pl-8 pr-3 py-1.5 rounded-full border border-gray-200 bg-[#F5F5F7]/70 text-xs text-[#1a1a1a] placeholder:text-[#616161] outline-none focus:bg-white focus:border-[#0078D4] transition-all"
                            />
                        </div>

                        <select
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                            aria-label="Filter by status"
                            className="px-3 py-1.5 rounded-full border border-gray-200 bg-[#F5F5F7]/70 text-xs font-medium text-[#262626] outline-none focus:bg-white focus:border-[#0078D4] transition-all cursor-pointer"
                        >
                            <option value="All">All Statuses</option>
                            <option value="Active">Active</option>
                            <option value="On Leave">On Leave</option>
                            <option value="Probation">Probation</option>
                            <option value="Inactive">Inactive</option>
                            <option value="Resigned">Resigned</option>
                        </select>
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-100">
                        <thead className="bg-[#F5F5F7]/80 border-b border-gray-200/70">
                            <tr>
                                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Employee
                                </th>
                                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Role
                                </th>
                                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Department
                                </th>
                                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Email
                                </th>
                                <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Status
                                </th>
                                <th className="px-4 py-2.5 text-right text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                    Actions
                                </th>
                            </tr>
                        </thead>

                        <tbody className="divide-y divide-gray-100">
                            {isEmployeesLoading && (
                                <tr>
                                    <td className="px-4 py-8 text-sm text-[#616161]" colSpan={6}>
                                        <span className="inline-flex items-center gap-2">
                                            <Loader2 className="h-4 w-4 animate-spin text-[#0078D4]" />
                                            Loading employees…
                                        </span>
                                    </td>
                                </tr>
                            )}
                            {!isEmployeesLoading && employeesData.length === 0 && (
                                <tr>
                                    <td className="px-4 py-8 text-sm text-[#616161] text-center" colSpan={6}>
                                        No employees yet. Add one with the button above.
                                    </td>
                                </tr>
                            )}
                            {!isEmployeesLoading && employeesData.length > 0 && filteredEmployees.length === 0 && (
                                <tr>
                                    <td className="px-4 py-8 text-sm text-[#616161] text-center" colSpan={6}>
                                        No employees match your current search or filter.
                                    </td>
                                </tr>
                            )}
                            {!isEmployeesLoading &&
                                filteredEmployees.map((employee) => (
                                    <tr key={employee.recordId} className="transition-colors hover:bg-[#F5F5F7]/60">
                                        <td className="px-4 py-2.5">
                                            <div className="flex items-center gap-3">
                                                <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#04163b] text-xs font-semibold text-white">
                                                    {employee.profilePhotoUrl ? (
                                                        // eslint-disable-next-line @next/next/no-img-element
                                                        <img
                                                            src={employee.profilePhotoUrl}
                                                            alt={employee.name}
                                                            className="h-full w-full object-cover"
                                                        />
                                                    ) : (
                                                        (employee.name || employee.employeeId || "E")
                                                            .split(/\s+/)
                                                            .filter(Boolean)
                                                            .slice(0, 2)
                                                            .map((p) => p[0]?.toUpperCase() ?? "")
                                                            .join("") || "E"
                                                    )}
                                                </div>
                                                <div>
                                                    <p className="text-sm font-semibold text-[#1a1a1a]">{employee.name}</p>
                                                    <p className="text-[11px] font-mono text-[#616161]">{employee.employeeId}</p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-4 py-2.5 text-sm text-[#262626]">{employee.role || <span className="text-gray-400">—</span>}</td>
                                        <td className="px-4 py-2.5 text-sm text-[#262626]">{employee.department || <span className="text-gray-400">—</span>}</td>
                                        <td className="px-4 py-2.5 text-sm text-[#262626]">{employee.email || <span className="text-gray-400">—</span>}</td>
                                        <td className="px-4 py-2.5">
                                            <EmployeeStatusBadge status={employee.status} />
                                        </td>
                                        <td className="px-4 py-2.5 text-right">
                                            <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                                                <button
                                                    type="button"
                                                    onClick={() => openViewEmployee(employee)}
                                                    disabled={actionBusy !== null || isSubmitting}
                                                    className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-gray-200/80 bg-white text-[#616161] transition hover:border-[#0078D4]/45 hover:text-[#0078D4] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                                                    title="View employee"
                                                    aria-label="View employee"
                                                >
                                                    {actionBusy?.recordId === employee.recordId &&
                                                        actionBusy.kind === "view" ? (
                                                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                                                    ) : (
                                                        <Eye className="h-4 w-4" aria-hidden />
                                                    )}
                                                </button>

                                                {(canWrite || isAdmin) && (
                                                    <button
                                                        type="button"
                                                        onClick={() => openEditEmployee(employee)}
                                                        disabled={actionBusy !== null || isSubmitting}
                                                        className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-gray-200/80 bg-white text-[#262626] transition hover:border-[#0078D4]/45 hover:text-[#0078D4] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                                                        title="Edit employee"
                                                        aria-label="Edit employee"
                                                    >
                                                        {actionBusy?.recordId === employee.recordId &&
                                                            actionBusy.kind === "edit" ? (
                                                            <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                                                        ) : (
                                                            <Pencil className="h-4 w-4" aria-hidden />
                                                        )}
                                                    </button>
                                                )}

                                                {(canDelete || isAdmin) && (
                                                    <button
                                                        type="button"
                                                        onClick={() => setDeleteConfirmTarget(employee)}
                                                        disabled={actionBusy !== null || isSubmitting}
                                                        className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-red-200 bg-red-50/80 text-red-600 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                                                        title="Delete employee"
                                                        aria-label="Delete employee"
                                                    >
                                                        {actionBusy?.recordId === employee.recordId &&
                                                            actionBusy.kind === "delete" ? (
                                                            <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                                                        ) : (
                                                            <Trash2 className="h-4 w-4" aria-hidden />
                                                        )}
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* View Employee Modal */}
            {isAddModalOpen && isViewOnly && (
                <div className="fixed inset-0 z-50 flex items-center justify-center px-4 py-6">
                    <div
                        className="absolute inset-0 bg-[#04163b]/60 backdrop-blur-xs"
                        aria-hidden
                        onClick={closeModal}
                    />
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="employee-view-title"
                        className="relative flex max-h-[min(90vh,800px)] w-full max-w-3xl flex-col overflow-hidden rounded-[16px] border border-gray-200/80 bg-white shadow-2xl"
                    >
                        <div className="relative overflow-hidden bg-[#04163b] text-white flex shrink-0 items-center justify-between gap-4 px-5 py-4">
                            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_85%_20%,rgba(0,120,212,0.32),transparent_60%)]" />
                            <div className="relative z-10 flex items-center gap-3.5 min-w-0">
                                <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/25 bg-[#0078D4] text-sm font-bold text-white shadow-sm">
                                    {(() => {
                                        const photoUrl = employeesData.find(
                                            (e) => e.employeeId === formValues.employeeId,
                                        )?.profilePhotoUrl;
                                        return photoUrl ? (
                                            // eslint-disable-next-line @next/next/no-img-element
                                            <img
                                                src={photoUrl}
                                                alt={String(formValues.fullName || formValues.employeeId || "Employee")}
                                                className="h-full w-full object-cover"
                                            />
                                        ) : (
                                            (String(formValues.fullName || formValues.employeeId || "E"))
                                                .split(/\s+/)
                                                .filter(Boolean)
                                                .slice(0, 2)
                                                .map((p) => p[0]?.toUpperCase() ?? "")
                                                .join("") || "E"
                                        );
                                    })()}
                                </div>
                                <div className="min-w-0">
                                    <span className="text-[10px] font-semibold uppercase tracking-widest text-[#38bdf8] block">
                                        Employee Profile
                                    </span>
                                    <h3 id="employee-view-title" className="text-lg font-light tracking-tight text-white truncate">
                                        {String(formValues.fullName || "").trim() || "Employee Details"}
                                    </h3>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={closeModal}
                                className="relative z-10 shrink-0 rounded-[8px] p-1.5 text-white/75 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
                                aria-label="Close"
                            >
                                <X className="h-5 w-5" strokeWidth={2} />
                            </button>
                        </div>

                        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">
                            {(() => {
                                const hasPhoto = Boolean(
                                    employeesData.find((e) => e.employeeId === formValues.employeeId)
                                        ?.profilePhotoUrl,
                                );
                                const hasContact = Boolean(
                                    String(formValues.officialEmail || "").trim() &&
                                        String(formValues.personalMobileNumber || "").trim(),
                                );
                                const hasRole = Boolean(
                                    String(formValues.department || "").trim() &&
                                        String(formValues.role || "").trim(),
                                );
                                const hasBankKyc = Boolean(
                                    String(formValues.accountNumber || "").trim() &&
                                        String(formValues.ifscCode || "").trim() &&
                                        String(formValues.panNumber || "").trim(),
                                );
                                const checks = [
                                    { label: "Profile Photo", done: hasPhoto },
                                    { label: "Email & Mobile", done: hasContact },
                                    { label: "Dept & Role", done: hasRole },
                                    { label: "Bank & PAN KYC", done: hasBankKyc },
                                ];
                                const doneCount = checks.filter((c) => c.done).length;
                                const pct = Math.round((doneCount / checks.length) * 100);
                                return (
                                    <div className="mb-6 rounded-[12px] border border-gray-200/80 bg-[#F5F5F7]/70 p-3.5 space-y-2.5">
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="text-xs font-semibold text-[#1a1a1a]">
                                                Onboarding Readiness
                                            </span>
                                            <span className="text-xs font-semibold text-[#0078D4] tabular-nums">
                                                {doneCount}/{checks.length} ({pct}%)
                                            </span>
                                        </div>
                                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-gray-200/80">
                                            <div
                                                className="h-full rounded-full bg-[#0078D4] transition-all duration-300"
                                                style={{ width: `${pct}%` }}
                                            />
                                        </div>
                                        <div className="flex flex-wrap gap-2">
                                            {checks.map((c) => (
                                                <span
                                                    key={c.label}
                                                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                                                        c.done
                                                            ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                                            : "border-amber-200 bg-amber-50 text-amber-800"
                                                    }`}
                                                >
                                                    <Check className={`h-3 w-3 ${c.done ? "opacity-100" : "opacity-30"}`} aria-hidden />
                                                    {c.label}
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                );
                            })()}
                            {formSections.map((section, index) => (
                                <div
                                    key={section.title}
                                    className={index > 0 ? "mt-6 border-t border-gray-200/80 pt-5" : ""}
                                >
                                    <span className="text-[10px] font-semibold uppercase tracking-widest text-[#0078D4] block">
                                        Section {index + 1}
                                    </span>
                                    <h4 className="text-sm font-semibold text-[#1a1a1a]">{section.title}</h4>
                                    <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                                        {section.fields.map((field) => {
                                            const raw = formValues[field.name];
                                            const display = typeof raw === "string" ? raw.trim() : "";
                                            const isWide = field.type === "textarea";
                                            return (
                                                <div
                                                    key={field.name}
                                                    className={`rounded-[10px] bg-[#F5F5F7]/70 border border-gray-200/70 p-3 ${isWide ? "sm:col-span-2" : ""}`}
                                                >
                                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#616161]">
                                                        {field.label}
                                                    </p>
                                                    <div className="mt-1">
                                                        {field.name === "employeeStatus" ? (
                                                            <EmployeeStatusBadge status={display} />
                                                        ) : (
                                                            <p
                                                                className={`text-sm font-medium text-[#1a1a1a] ${
                                                                    isWide ? "whitespace-pre-wrap break-words" : "break-words"
                                                                }`}
                                                            >
                                                                {display || "—"}
                                                            </p>
                                                        )}
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            ))}
                        </div>

                        <div className="flex shrink-0 justify-end border-t border-gray-100 bg-white px-5 py-3.5">
                            <button
                                type="button"
                                onClick={closeModal}
                                className="rounded-full bg-[#0078D4] hover:bg-[#106ebe] px-5 py-2 text-xs sm:text-sm font-medium text-white shadow-xs transition-colors cursor-pointer"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Add / Edit Employee Modal */}
            {isAddModalOpen && !isViewOnly && (
                <div className="fixed inset-0 z-50 flex items-center justify-center px-4 py-6">
                    <div
                        className="absolute inset-0 bg-[#04163b]/60 backdrop-blur-xs"
                        aria-hidden
                        onClick={() => {
                            if (!isSubmitting) closeModal();
                        }}
                    />
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="add-employee-title"
                        className="relative flex max-h-[min(94vh,900px)] w-full max-w-5xl flex-col overflow-hidden rounded-[16px] border border-gray-200/80 bg-white shadow-2xl"
                    >
                        <div className="relative overflow-hidden flex shrink-0 items-start justify-between gap-4 border-b border-white/10 bg-[#04163b] text-white px-5 py-4">
                            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_85%_20%,rgba(0,120,212,0.34),transparent_60%)]" />
                            <div className="relative z-10 min-w-0">
                                <span className="text-[10px] font-semibold uppercase tracking-widest text-[#38bdf8] block">
                                    HRMS Registration
                                </span>
                                <h3 id="add-employee-title" className="text-lg font-light text-white tracking-tight">
                                    {editingRecordId !== null ? "Edit Employee" : "Add Employee"}
                                </h3>
                                <p className="mt-0.5 text-xs text-white/70">
                                    {editingRecordId !== null
                                        ? "Update profile details and save changes."
                                        : "Register a complete employee profile with HRMS details."}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => {
                                    if (!isSubmitting) closeModal();
                                }}
                                disabled={isSubmitting}
                                className="relative z-10 shrink-0 rounded-[8px] p-1.5 text-white/75 transition-colors hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                                aria-label="Close"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <form onSubmit={handleSaveEmployee} className="flex min-h-0 flex-1 flex-col">
                            <div className="flex-1 overflow-y-auto p-5">
                                <div className="flex flex-col gap-6">
                                    {editingRecordId !== null && (
                                        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-gray-200/80 bg-[#F5F5F7]/70 p-3.5">
                                            <div className="flex items-center gap-3 min-w-0">
                                                <EmployeeAvatar
                                                    name={String(formValues.fullName || "")}
                                                    employeeId={String(formValues.employeeId || "")}
                                                    photoUrl={
                                                        employeesData.find((e) => e.recordId === editingRecordId)
                                                            ?.profilePhotoUrl
                                                    }
                                                    size="md"
                                                />
                                                <div className="min-w-0">
                                                    <p className="text-xs font-semibold text-[#1a1a1a]">Profile Photo</p>
                                                    <p className="text-[11px] text-[#616161] truncate">
                                                        Shown in Employee Portal, Admin HRMS &amp; Analytics
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-2 shrink-0">
                                                <input
                                                    ref={adminPhotoInputRef}
                                                    type="file"
                                                    accept="image/jpeg,image/png,image/webp"
                                                    onChange={(e) => void handleAdminPhotoChange(e)}
                                                    className="hidden"
                                                />
                                                <button
                                                    type="button"
                                                    disabled={isUploadingPhoto}
                                                    onClick={() => adminPhotoInputRef.current?.click()}
                                                    className="inline-flex items-center gap-1.5 rounded-[8px] bg-[#0078D4] hover:bg-[#106ebe] px-3 py-1.5 text-xs font-medium text-white transition-colors cursor-pointer disabled:opacity-50"
                                                >
                                                    {isUploadingPhoto ? (
                                                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
                                                    ) : (
                                                        <Camera className="h-3.5 w-3.5" aria-hidden />
                                                    )}
                                                    {employeesData.find((e) => e.recordId === editingRecordId)
                                                        ?.profilePhotoUrl
                                                        ? "Change Photo"
                                                        : "Upload Photo"}
                                                </button>
                                                {employeesData.find((e) => e.recordId === editingRecordId)
                                                    ?.profilePhotoUrl ? (
                                                    <button
                                                        type="button"
                                                        disabled={isUploadingPhoto}
                                                        onClick={() => void handleAdminRemovePhoto()}
                                                        className="inline-flex items-center gap-1 rounded-[8px] border border-red-200 bg-red-50 hover:bg-red-100 px-2.5 py-1.5 text-xs font-medium text-red-700 transition-colors cursor-pointer disabled:opacity-50"
                                                    >
                                                        <Trash2 className="h-3.5 w-3.5" aria-hidden />
                                                        Remove
                                                    </button>
                                                ) : null}
                                            </div>
                                        </div>
                                    )}
                                    {formSections.map((section, index) => (
                                        <section
                                            key={section.title}
                                            className={index > 0 ? "border-t border-gray-100 pt-5" : ""}
                                        >
                                            <span className="text-[10px] font-semibold uppercase tracking-widest text-[#0078D4] block">
                                                Section {index + 1}
                                            </span>
                                            <h4 className="text-sm font-semibold text-[#1a1a1a]">{section.title}</h4>
                                            <p className="mt-0.5 text-xs text-[#616161]">{section.subtitle}</p>
                                            <div className="mt-3 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                                                {section.fields.map((field) => renderField(field))}
                                            </div>
                                        </section>
                                    ))}
                                </div>
                            </div>

                            <div className="flex shrink-0 items-center justify-end gap-2.5 border-t border-gray-100 px-5 py-3.5">
                                <button
                                    type="button"
                                    onClick={closeModal}
                                    disabled={isSubmitting}
                                    className="rounded-full border border-gray-200 px-4 py-2 text-xs sm:text-sm font-medium text-[#262626] transition-colors hover:bg-[#F5F5F7] disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={isSubmitting}
                                    className="inline-flex items-center gap-2 rounded-full bg-[#0078D4] hover:bg-[#106ebe] px-5 py-2 text-xs sm:text-sm font-medium text-white shadow-xs transition-colors disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
                                >
                                    {isSubmitting ? (
                                        <>
                                            <Loader2 className="h-4 w-4 animate-spin" />
                                            <span>Saving…</span>
                                        </>
                                    ) : editingRecordId !== null ? (
                                        "Update employee"
                                    ) : (
                                        "Save employee"
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Delete Confirmation Modal */}
            {deleteConfirmTarget && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#04163b]/60 backdrop-blur-xs">
                    <div className="w-full max-w-md bg-white rounded-[16px] p-5 shadow-2xl space-y-4 border border-gray-200/80">
                        <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-red-50 border border-red-200 text-red-600">
                                <AlertTriangle className="h-5 w-5" />
                            </div>
                            <div>
                                <h3 className="text-base font-semibold text-[#1a1a1a]">Delete Employee?</h3>
                                <p className="text-xs font-mono text-[#616161]">ID: {deleteConfirmTarget.employeeId}</p>
                            </div>
                        </div>

                        <p className="text-sm text-[#262626] leading-relaxed">
                            Are you sure you want to delete{" "}
                            <span className="font-semibold text-[#1a1a1a]">
                                {deleteConfirmTarget.name || deleteConfirmTarget.employeeId}
                            </span>
                            ? They will be moved to the{" "}
                            <span className="font-semibold text-[#1a1a1a]">Archived Employee</span> section and hidden from active lists.
                        </p>

                        <div className="flex justify-end gap-2.5 pt-1">
                            <button
                                type="button"
                                onClick={() => setDeleteConfirmTarget(null)}
                                disabled={actionBusy !== null}
                                className="rounded-full border border-gray-200 px-4 py-2 text-xs sm:text-sm font-medium text-[#262626] hover:bg-[#F5F5F7] transition disabled:opacity-50 cursor-pointer"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                onClick={() => void confirmDeleteEmployee(deleteConfirmTarget)}
                                disabled={actionBusy !== null}
                                className="inline-flex items-center gap-1.5 rounded-full bg-red-600 px-4 py-2 text-xs sm:text-sm font-medium text-white shadow-xs hover:bg-red-700 transition disabled:opacity-50 cursor-pointer"
                            >
                                {actionBusy?.kind === "delete" ? (
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                    <Trash2 className="h-4 w-4" />
                                )}
                                <span>Confirm Delete</span>
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Toast Notification */}
            {toastState && (
                <Toast
                    message={toastState.message}
                    type={toastState.type}
                    onClose={() => setToastState(null)}
                />
            )}
        </div>
    );
}
