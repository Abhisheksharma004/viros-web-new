"use client";

type EmployeeAvatarProps = {
    name?: string | null;
    employeeId?: string | null;
    photoUrl?: string | null;
    size?: "xs" | "sm" | "md";
    className?: string;
};

const SIZE_CLASSES = {
    xs: "h-6 w-6 text-[10px]",
    sm: "h-8 w-8 text-[11px]",
    md: "h-9 w-9 text-xs",
} as const;

function getInitials(name?: string | null, employeeId?: string | null): string {
    const label = (name ?? "").trim() || (employeeId ?? "").trim() || "E";
    const parts = label.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
        return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
    }
    return label.slice(0, 2).toUpperCase();
}

export default function EmployeeAvatar({
    name,
    employeeId,
    photoUrl,
    size = "sm",
    className = "",
}: EmployeeAvatarProps) {
    const src = (photoUrl ?? "").trim();

    return (
        <span
            className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#04163b] font-semibold text-white ring-1 ring-black/5 dark:bg-[#0078D4] dark:ring-white/15 ${SIZE_CLASSES[size]} ${className}`}
        >
            {src ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                    src={src}
                    alt={(name ?? employeeId ?? "Employee").trim() || "Employee"}
                    className="h-full w-full object-cover"
                />
            ) : (
                getInitials(name, employeeId)
            )}
        </span>
    );
}
