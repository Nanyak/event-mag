"use client";

import Image from "next/image";
import Link from "next/link";
import { BadgePlus, LogIn, LogOut } from "lucide-react";
import { useRouter, usePathname } from "next/navigation";
import { getUserData, removeUserData } from "@/app/utils/cookies";
import { useEffect, useState } from "react";
import DropDownMenu from "./DropDownMenu";

const Header = () => {
  const [user, setUser] = useState(null);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const userData = getUserData();
    setUser(userData);
  }, [pathname]);

  const handleLogout = async () => {
    try {
      await fetch("http://localhost:3001/auth/logout", {
        method: "POST",
        credentials: "include",
      });
      removeUserData();
      setUser(null);
      router.push("/");
      console.log("Logged out");
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  return (
    <header className="px-5 py-3 bg-white shadow-sm font-work-sans">
      <nav className="flex justify-between items-center">
        <Link href="/">
          <Image src="/" alt="logo" width={144} height={30} />
        </Link>
        <div className="flex items-center gap-5 text-black">
          <Link
            href={user ? "/events/create?step=info" : "/auth/login"}
          >
            <span className="max-sm:hidden">Create</span>
            <BadgePlus className="size-6 sm:hidden" />
          </Link>
          {user ? (
            <DropDownMenu onLogout={handleLogout}></DropDownMenu>
          ) : (
            <Link href="/auth/login">
              <span className="max-sm:hidden">Login</span>
              <LogIn className="size-6 sm:hidden text-red-500" />
            </Link>
          )}
        </div>
      </nav>
    </header>
  );
};

export default Header;
