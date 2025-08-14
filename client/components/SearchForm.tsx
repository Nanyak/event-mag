"use client";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import SearchFormReset from "./SearchFormReset";

const SearchForm = () => {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const query = searchParams.get("query") || "";

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const searchQuery = formData.get("query") as string;

    // Create new URLSearchParams
    const params = new URLSearchParams(searchParams);

    // Set the query parameter
    if (searchQuery) {
      params.set("query", searchQuery);
    } else {
      params.delete("query");
    }

    // Reset to page 1 when searching
    params.set("page", "1");

    // Update the URL
    router.push(`${pathname}?${params.toString()}`);
  };

  return (
    <form onSubmit={handleSubmit} className="search-form">
      <input
        name="query"
        defaultValue={query}
        className="search-input"
        placeholder="What are you looking for today?"
      />
      <div className="flex gap-2">
        {query && <SearchFormReset />}
        <button type="submit" className="search-btn text-white">
          S
        </button>
      </div>
    </form>
  );
};

export default SearchForm;
