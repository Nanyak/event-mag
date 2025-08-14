import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

export default function CategoryNavBar() {
  const [categories, setCategories] = useState<{ _id: string; name: string }[]>(
    []
  );
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    fetch("http://localhost:3001/events/categories/getAll")
      .then((res) => res.json())
      .then((data) => {
        // Move "Other" to the end
        const sorted = [
          ...data.filter((cat: any) => cat.name !== "Other"),
          ...data.filter((cat: any) => cat.name === "Other"),
        ];
        setCategories(sorted);
      })
      .catch(() => setCategories([]));
  }, []);

  const handleCategoryClick = (id: string | null) => {
    const params = new URLSearchParams(searchParams);
    if (id) {
      params.set("category", id);
    } else {
      params.delete("category");
    }
    router.push(`?${params.toString()}`);
  };

  return (
    <div className="w-full">
      <nav className="bg-black flex justify-center py-5">
        <button
          className="text-white mx-8 font-medium text-lg transition-colors duration-200 hover:text-green-400 focus:outline-none"
          type="button"
          onClick={() => handleCategoryClick(null)}
        >
          All
        </button>
        {categories.map((cat) => (
          <button
            key={cat._id}
            className="text-white mx-8 font-medium text-lg transition-colors duration-200 hover:text-green-400 focus:outline-none"
            type="button"
            onClick={() => handleCategoryClick(cat._id)}
          >
            {cat.name}
          </button>
        ))}
      </nav>
    </div>
  );
}
