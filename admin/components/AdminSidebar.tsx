"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/", label: "Dashboard" },
  { href: "/events", label: "Events" },
  { href: "/users", label: "Users" },
  { href: "/queue", label: "Queue" },
];

export default function AdminSidebar() {
  const pathname = usePathname();
  return (
    <aside className="w-56 min-h-screen bg-gray-100 border-r p-4">
      <nav className="flex flex-col gap-2">
        {navItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "px-3 py-2 rounded hover:bg-gray-200 font-medium",
              pathname === item.href && "bg-gray-300"
            )}
          >
            {item.label}
          </Link>
        ))}
      </nav>
    </aside>
  );
}
