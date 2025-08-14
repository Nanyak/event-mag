"use client";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { cn } from "@/lib/utils";

const links = [
  { label: "Summary", path: "summary" },
  { label: "Check-in", path: "check-in" },
  { label: "Members", path: "members" },
  { label: "Orders", path: "orders" },
  { label: "Seats", path: "seats" },
  { label: "Edit", path: "edit" },
];

export default function EventDetailSidebar() {
  const params = useParams();
  const searchParams = useSearchParams();
  const eventId = params.id;
  const showingId = searchParams.get("showingId");

  return (
    <aside className="w-64 bg-[#1a2b2b] min-h-screen flex flex-col">
      <div className="p-6 text-white font-bold text-xl">Event Management</div>
      <nav className="flex-1">
        {links.map((link) => (
          <Link
            key={link.path}
            href={`/organizer/events/${eventId}/${link.path}${
              showingId ? `?showingId=${showingId}` : ""
            }`}
            className={cn(
              "block px-6 py-3 text-white hover:bg-[#223838] transition-colors"
            )}
          >
            {link.label}
          </Link>
        ))}
      </nav>
    </aside>
  );
}
