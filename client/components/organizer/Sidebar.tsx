import { Home, FileText, BarChart2 } from "lucide-react";
import SidebarLink from "./SidebarLink";

const links = [
  { icon: <Home />, label: "My Events", href: "/organizer/events" },
  {
    icon: <BarChart2 />,
    label: "Check-in Management",
    href: "/organizer/check-in",
  },
  {
    icon: <FileText />,
    label: "Terms for Organizers",
    href: "/organizer/terms",
  },
];

export default function Sidebar() {
  return (
    <aside className="w-64 bg-[#1a2b2b] h-screen flex flex-col">
      <div className="p-6 text-white font-bold text-xl">Organizer Center</div>
      <nav className="flex-1">
        {links.map((link) => (
          <SidebarLink key={link.href} {...link} />
        ))}
      </nav>
      <div className="p-4 mt-auto">
        <div className="text-white text-sm">Language</div>
      </div>
    </aside>
  );
}
