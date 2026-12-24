export type AdminPageMeta = {
    title: string;
    subtitle?: string;
};

/** Longest paths first so nested routes match before parents. */
const ADMIN_PAGE_META_ENTRIES: { path: string; title: string; subtitle?: string }[] = [
    {
        path: "/admin-dashboard/delete-employee",
        title: "Archived Employee",
        subtitle: "View archived employees and recover or permanently delete them.",
    },
    {
        path: "/admin-dashboard/reports/newsletter",
        title: "Newsletter",
        subtitle: "Footer newsletter subscribers.",
    },
    {
        path: "/admin-dashboard/activity",
        title: "Activity Log",
        subtitle: "Admin activity records.",
    },
    {
        path: "/admin-dashboard/without-amc-report",
        title: "Without AMC Report",
        subtitle: "Non-AMC service records.",
    },
    {
        path: "/admin-dashboard/amc-report",
        title: "AMC Report",
        subtitle: "AMC service work records.",
    },
    {
        path: "/admin-dashboard/expense-management",
        title: "Expense Management",
        subtitle: "Review employee monthly expense batches and approve or reject claims.",
    },
    {
        path: "/admin-dashboard/employee-access",
        title: "Employee Access",
        subtitle: "Manage employee logins.",
    },
    {
        path: "/admin-dashboard/leave-request",
        title: "Leave requests",
        subtitle: "Approve or reject leave.",
    },
    {
        path: "/admin-dashboard/leave-policy",
        title: "Leave policy",
        subtitle: "Manage leave rules.",
    },
    {
        path: "/admin-dashboard/proposal/new",
        title: "New proposal",
        subtitle: "Create a client project proposal.",
    },
    {
        path: "/admin-dashboard/proposal",
        title: "Proposals",
        subtitle: "Create and track client project proposals.",
    },
    {
        path: "/admin-dashboard/letter/new",
        title: "New letter",
        subtitle: "Create a business letter for a client.",
    },
    {
        path: "/admin-dashboard/letter",
        title: "Letters",
        subtitle: "Create and track business letters.",
    },
    {
        path: "/admin-dashboard/offer-letter/new",
        title: "New offer letter",
        subtitle: "Create an employment offer letter for a candidate.",
    },
    {
        path: "/admin-dashboard/offer-letter",
        title: "Offer letters",
        subtitle: "Create and track employment offer letters.",
    },
    {
        path: "/admin-dashboard/add-company",
        title: "Companies",
        subtitle: "Manage company records.",
    },
    {
        path: "/admin-dashboard/add-asset",
        title: "Assets",
        subtitle: "Track company assets.",
    },
    {
        path: "/admin-dashboard/attendance",
        title: "Attendance",
        subtitle: "Employee attendance records.",
    },
    {
        path: "/admin-dashboard/work-entries",
        title: "Employee Work Entries",
        subtitle: "Employee daily work logs.",
    },
    {
        path: "/admin-dashboard/employees",
        title: "Employee directory",
        subtitle: "Manage employee details.",
    },
    {
        path: "/admin-dashboard/department",
        title: "Departments",
        subtitle: "Department overview.",
    },
    {
        path: "/admin-dashboard/tasks",
        title: "Tasks Management",
        subtitle: "Track assigned tasks.",
    },
    {
        path: "/admin-dashboard/settings",
        title: "Admin profile",
        subtitle: "Your display name for task assignments.",
    },
    {
        path: "/admin-dashboard/salary",
        title: "Employee salary setup",
        subtitle: "Manage salary structure.",
    },
    {
        path: "/admin-dashboard/advance-payment",
        title: "Advance Paymet",
        subtitle: "Record advances and plan salary recovery.",
    },
    {
        path: "/admin-dashboard/payroll/history",
        title: "Payroll history",
        subtitle: "Salary payment records and payslip receipts.",
    },
    {
        path: "/admin-dashboard/payroll",
        title: "Payroll",
        subtitle: "Salary setup, advance recovery, and monthly payroll processing.",
    },
    {
        path: "/admin-dashboard/shift",
        title: "Employee shifts",
        subtitle: "Manage work shifts.",
    },
    {
        path: "/admin-dashboard/roles",
        title: "Role directory",
        subtitle: "Manage employee roles.",
    },
    {
        path: "/admin-dashboard",
        title: "Admin Overview",
        subtitle: "Admin control panel.",
    },
];

function titleFromPath(pathname: string): string {
    const segment = pathname.split("/").filter(Boolean).pop() ?? "Admin";
    return segment
        .split("-")
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(" ");
}

export function getAdminPageMeta(pathname: string | null): AdminPageMeta {
    if (!pathname?.startsWith("/admin-dashboard")) {
        return { title: "Admin", subtitle: "Admin panel." };
    }

    const match = ADMIN_PAGE_META_ENTRIES.find(
        (entry) => pathname === entry.path || pathname.startsWith(`${entry.path}/`),
    );

    if (match) {
        return { title: match.title, subtitle: match.subtitle };
    }

    return {
        title: titleFromPath(pathname),
        subtitle: "Admin panel.",
    };
}