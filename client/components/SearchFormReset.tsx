"use client";
import { useRouter, usePathname } from "next/navigation";

const SearchFormReset = () => {
  const router = useRouter();
  const pathname = usePathname();

  const reset = () => {
    // Clear the search query from URL
    router.push(pathname);
    //clear the form
    const form = document.querySelector(".search-form") as HTMLFormElement;
    if (form) form.reset();
  };

  return (
    <button type="button" onClick={reset} className="search-btn text-white">
      X
    </button>
  );
};

export default SearchFormReset;
