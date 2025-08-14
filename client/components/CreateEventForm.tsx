"use client";

import { useState, useEffect } from "react";
import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { getUserData } from "@/app/utils/cookies";
import { useEventCreateContext } from "@/app/(root)/events/create/layout"; // adjust path if needed
import { Input } from "@/components/ui/input";
import { Textarea } from "./ui/textarea";
import { Button } from "./ui/button";
import Image from "next/image";

interface CreateEventFormProps {
  className?: string;
}

export default function CreateEventForm({ className }: CreateEventFormProps) {
  const router = useRouter();
  const user = getUserData();
  const [error, setError] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string>("");
  const [uploading, setUploading] = useState(false);
  const [categories, setCategories] = useState<{ _id: string; name: string }[]>(
    []
  );
  const [categoriesLoading, setCategoriesLoading] = useState(true);

  const { data, setData } = useEventCreateContext();

  useEffect(() => {
    async function fetchCategories() {
      setCategoriesLoading(true);
      try {
        const res = await fetch(
          "http://localhost:3001/events/categories/getAll"
        );
        const data = await res.json();
        setCategories(data);
      } catch (err) {
        setCategories([]);
      } finally {
        setCategoriesLoading(false);
      }
    }
    fetchCategories();
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      const previewUrl = URL.createObjectURL(file);
      setPreview(previewUrl);
    }
  };

  const uploadImage = async (file: File) => {
    try {
      setUploading(true);
      // Generate a unique key for the file
      const timestamp = new Date().getTime();
      const uniqueKey = `event-images/${user?.username}/${timestamp}-${file.name}`;

      // Get signed URL from server
      const response = await fetch("http://localhost:3001/s3/upload-url", {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ key: uniqueKey }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to get upload URL");
      }

      const res = await response.json();

      // Upload file to S3
      const uploadResponse = await fetch(res.uploadURL.url, {
        method: "PUT",
        body: file,
        headers: {
          "Content-Type": file.type,
        },
      });

      if (!uploadResponse.ok) {
        throw new Error("Failed to upload file");
      }

      // Get the file URL from the response
      const fileUrl = res.uploadURL.url.split("?")[0];
      return fileUrl;
    } catch (error) {
      console.error("Error uploading file:", error);
      throw error;
    } finally {
      setUploading(false);
    }
  };

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) => {
    const { name, value } = e.target;
    setData((prev) => ({
      ...prev,
      info: {
        ...prev.info,
        [name]: value,
      },
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!data.info.title.trim()) {
      setError("Title is required");
      return;
    }

    if (!data.info.description.trim()) {
      setError("Description is required");
      return;
    }

    if (!data.info.category._id) {
      setError("Category is required");
      return;
    }

    if (!data.info.eventDate.trim()) {
      setError("Event date is required");
      return;
    }

    if (!data.info.location.trim()) {
      setError("Location is required");
      return;
    }

    try {
      // If there's a new file selected, upload it first
      if (selectedFile) {
        const imageUrl = await uploadImage(selectedFile);
        setData((prev) => ({
          ...prev,
          info: {
            ...prev.info,
            image: imageUrl,
          },
        }));
      }

      // Redirect to the tickets step after validation
      router.push("/events/create?step=tickets");
    } catch (err) {
      console.error(err);
      setError("Failed to upload image");
    }
  };

  return (
    <form onSubmit={handleSubmit} className={`space-y-6 ${className}`}>
      <div className="space-y-4">
        <div>
          <label htmlFor="title" className="block text-16-medium mb-2">
            Event Title
          </label>
          <Input
            id="title"
            name="title"
            type="text"
            required
            value={data.info.title}
            onChange={handleChange}
            className="border-[3px] border-black px-5 py-7 rounded-md !text-[18px] text-black font-semibold mt-3 placeholder:text-black-300;"
            placeholder="Enter event title"
          />
        </div>

        <div>
          <label htmlFor="description" className="block text-16-medium mb-2">
            Description
          </label>
          <Textarea
            id="description"
            name="description"
            required
            value={data.info.description}
            onChange={handleChange}
            className="border-[3px] border-black px-5 py-7 rounded-md !text-[18px] text-black font-semibold mt-3 placeholder:text-black-300;"
            placeholder="Enter event description"
          />
        </div>

        <div>
          <label htmlFor="image" className="block text-16-medium mb-2">
            Event Image
          </label>
          <Input
            id="image"
            name="image"
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="border-[3px] border-black px-5 py-7 rounded-md !text-[18px] text-black font-semibold mt-3 placeholder:text-black-300;"
          />
          {(preview || data.info.image) && (
            <div className="mt-4">
              <div className="relative w-full h-48">
                <Image
                  src={preview || data.info.image}
                  alt="Event preview"
                  fill
                  className="object-cover rounded-lg"
                />
              </div>
            </div>
          )}
        </div>

        <div>
          <label htmlFor="category" className="block text-16-medium mb-2">
            Category
          </label>
          {categoriesLoading ? (
            <div>Loading categories...</div>
          ) : (
            <select
              id="category"
              name="category"
              required
              value={data.info.category._id || ""}
              onChange={(e) => {
                const selected = categories.find(
                  (cat) => cat._id === e.target.value
                );
                setData((prev) => ({
                  ...prev,
                  info: {
                    ...prev.info,
                    category: selected || { _id: "", name: "" },
                  },
                }));
              }}
              className="border-[3px] border-black px-3 py-5 rounded-md !text-[16px] text-black font-semibold mt-3 placeholder:text-black-300;"
            >
              <option value="">Select a category</option>
              {categories.map((cat) => (
                <option key={cat._id} value={cat._id}>
                  {cat.name}
                </option>
              ))}
            </select>
          )}
        </div>

        <div>
          <label htmlFor="eventDate" className="block text-16-medium mb-2">
            Event Date
          </label>
          <Input
            id="eventDate"
            name="eventDate"
            type="datetime-local"
            required
            value={data.info.eventDate}
            onChange={handleChange}
            className="border-[3px] border-black px-5 py-7 rounded-md !text-[18px] text-black font-semibold mt-3 placeholder:text-black-300;"
          />
        </div>

        <div>
          <label htmlFor="location" className="block text-16-medium mb-2">
            Location
          </label>
          <Input
            id="location"
            name="location"
            type="text"
            required
            value={data.info.location}
            onChange={handleChange}
            className="border-[3px] border-black px-5 py-7 rounded-md !text-[18px] text-black font-semibold mt-3 placeholder:text-black-300;"
            placeholder="Enter event location"
          />
        </div>
      </div>
      {error && (
        <p className="text-red-500 text-14-regular mt-2 text-center">{error}</p>
      )}

      <Button
        type="submit"
        className="startup-form_btn !mt-8"
        disabled={uploading}
      >
        {uploading ? "Uploading..." : "Next"}
      </Button>
    </form>
  );
}
