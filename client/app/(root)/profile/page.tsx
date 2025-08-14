"use client";
import Image from "next/image";
import { UserType, PostType } from "@/components/type";
import EventCard from "@/components/EventCard";
import { getUserData, setUserData } from "@/app/utils/cookies";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

export default function ProfilePage() {
  const [user, setUser] = useState<UserType | null>(null);
  const [formData, setFormData] = useState<UserType | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string>("");
  const [uploading, setUploading] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const userData = getUserData();
    if (userData) {
      setUser(userData);
      setFormData(userData);
    } else {
      router.push("/auth/login");
    }
  }, [router]);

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
      const uniqueKey = `profile-images/${user?.username}/${timestamp}-${file.name}`;

      console.log("Generated key:", uniqueKey); // Debug log
      const requestBody = { key: uniqueKey };
      console.log("Request body:", requestBody); // Debug log

      // Get signed URL from server
      const response = await fetch("http://localhost:3001/s3/upload-url", {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        const errorData = await response.json();
        console.error("Server error response:", errorData); // Debug log
        throw new Error(errorData.message || "Failed to get upload URL");
      }

      const res = await response.json();
      console.log("Upload URL response:", res); // Debug log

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData) return;

    try {
      let imageUrl = formData.image;

      // If there's a new file selected, upload it first
      if (selectedFile) {
        imageUrl = await uploadImage(selectedFile);
      }

      const updatedData = {
        ...formData,
        image: imageUrl,
      };

      const res = await fetch("http://localhost:3001/user/update", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(updatedData),
      });

      if (!res.ok) throw new Error("Failed to update user");

      const updatedUser = await res.json();
      setUser(updatedUser);
      setFormData(updatedUser);
      setUserData(updatedUser);
      setSelectedFile(null);
      setPreview("");
    } catch (err) {
      console.error(err);
    }
  };

  if (!user) {
    return <div>Loading...</div>;
  }

  return (
    <>
      <section className="profile_container">
        <div className="profile_card">
          <div className="profile_title">
            <h3 className="text-24-black uppercase text-center line-clamp-1">
              {user.name}
            </h3>
          </div>

          <div className="relative">
            <Image
              src={preview || user.image || "/default-avatar.png"}
              alt={user.name || ""}
              width={220}
              height={220}
              className="profile_image"
            />
          </div>

          <p className="text-30-extrabold mt-7 text-center">@{user.username}</p>
          <p className="mt-1 text-center text-14-normal">
            {user.bio || "No bio yet"}
          </p>
        </div>

        <div className="flex-1 flex flex-col gap-5 lg:-mt-5">
          <p className="text-30-bold">Profile</p>
          <form onSubmit={handleSubmit} className={`space-y-6 px-20`}>
            <div className="space-y-4">
              <div>
                <label htmlFor="name" className="block text-16-medium mb-2">
                  Name
                </label>
                <Input
                  id="name"
                  name="name"
                  type="text"
                  required
                  value={formData?.name || ""}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  className="border-[3px] border-black px-5 py-7 rounded-md !text-[18px] text-black font-semibold mt-3 placeholder:text-black-300;"
                  placeholder="Enter your name"
                />
                <label htmlFor="image" className="block text-16-medium mb-2">
                  Profile Image
                </label>
                <Input
                  id="image"
                  name="image"
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="border-[3px] border-black px-5 py-7 rounded-md !text-[18px] text-black font-semibold mt-3 placeholder:text-black-300;"
                />
                <label htmlFor="bio" className="block text-16-medium mb-2">
                  Bio
                </label>
                <Textarea
                  id="bio"
                  name="bio"
                  value={formData?.bio || ""}
                  onChange={(e) =>
                    setFormData({ ...formData, bio: e.target.value })
                  }
                  className="border-[3px] border-black px-5 py-7 rounded-md !text-[18px] text-black font-semibold mt-3 placeholder:text-black-300;"
                  placeholder="Enter your bio"
                />
              </div>
            </div>
            <Button
              type="submit"
              className="startup-form_btn !mt-8"
              disabled={uploading}
            >
              {uploading ? "Uploading..." : "Submit"}
            </Button>
          </form>
        </div>
      </section>
    </>
  );
}
