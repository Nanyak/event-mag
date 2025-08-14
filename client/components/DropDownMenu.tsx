import { removeUserData } from "@/app/utils/cookies";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuItem,
} from "@radix-ui/react-dropdown-menu";
import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
interface DropDownMenuProps {
  onLogout: () => void;
}
function DropDownMenu({ onLogout }: DropDownMenuProps) {
  const router = useRouter();
  return (
    <section>
      <DropdownMenu>
        <DropdownMenuTrigger>My Account</DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuSeparator />
          <DropdownMenuItem>
            <button onClick={() => router.push("/my-tickets")}>
              My Tickets
            </button>
          </DropdownMenuItem>
          <DropdownMenuItem>
            <button onClick={() => router.push("/organizer/events")}>
              My Events
            </button>
          </DropdownMenuItem>
          <DropdownMenuItem>
            <button onClick={() => router.push("/profile")}>My Account</button>
          </DropdownMenuItem>
          <DropdownMenuItem>
            <button onClick={onLogout}>
              <span className="max-sm:hidden">Logout</span>
              <LogOut className="size-6 sm:hidden text-red-500" />
            </button>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </section>
  );
}

export default DropDownMenu;
