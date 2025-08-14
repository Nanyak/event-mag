"use client";
import Image from "next/image";
import { UserType, PostType } from "@/components/type";
import EventCard from "@/components/EventCard";
import { getUserData } from "@/app/utils/cookies";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";

const Page = () => {
  const router = useRouter();
  const user = getUserData();

  const {
    data: events,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["userEvents", user?._id],
    queryFn: async () => {
      if (!user?._id) {
        router.push("/auth/login");
        return [];
      }
      const res = await fetch(`http://localhost:3001/events/user/${user._id}`, {
        credentials: "include",
      });
      if (!res.ok) {
        throw new Error("Failed to fetch events");
      }
      return res.json();
    },
    enabled: !!user?._id,
  });

  if (!user) {
    return (
      <div className="flex justify-center items-center min-h-[400px]">
        <p>Please log in to view your events</p>
      </div>
    );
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

          <Image
            src={user.image || "/default-avatar.png"}
            alt={user.name ?? ""}
            width={220}
            height={220}
            className="profile_image"
          />

          <p className="text-30-extrabold mt-7 text-center">@{user.username}</p>
          <p className="mt-1 text-center text-14-normal">
            {user.bio || "No bio yet"}
          </p>
        </div>

        <div className="flex-1 flex flex-col gap-5 lg:-mt-5">
          <p className="text-30-bold">Events</p>
          <ul className="card_grid-sm">
            {isLoading ? (
              <div className="flex justify-center items-center min-h-[200px]">
                <p>Loading events...</p>
              </div>
            ) : error ? (
              <div className="flex justify-center items-center min-h-[200px]">
                <p className="text-red-500">
                  Error loading events. Please try again later.
                </p>
              </div>
            ) : events?.length > 0 ? (
              events.map((event: PostType) => (
                <EventCard key={event._id} post={event} />
              ))
            ) : (
              <div className="flex justify-center items-center min-h-[200px]">
                <p className="text-gray-500">No events were found</p>
              </div>
            )}
          </ul>
        </div>
      </section>
    </>
  );
};

export default Page;
