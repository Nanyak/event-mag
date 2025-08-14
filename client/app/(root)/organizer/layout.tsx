import Sidebar from "@/components/organizer/Sidebar";
import "../../globals.css";

export default function OrganizerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen">
      <main className="flex-1 bg-gray-50">{children}</main>
    </div>
  );
}
