"use client";
import Image from "next/image";
import { UserType, PostType } from "@/components/type";
import EventCard from "@/components/EventCard";
import { getUserData } from "@/app/utils/cookies";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";

async function fetchUser(id: string) {
  const res = await fetch(`http://localhost:3001/users/${id}`, {
    credentials: "include",
  });
  if (!res.ok) {
    throw new Error("Failed to fetch user");
  }
  return res.json();
}

async function fetchUserEvents(userId: string) {
  const res = await fetch(`http://localhost:3001/events/user/${userId}`, {
    credentials: "include",
  });
  if (!res.ok) {
    throw new Error("Failed to fetch events");
  }
  return res.json();
}

const Page = () => {
  const params = useParams();
  const userId = params.id as string;

  const {
    data: user,
    isLoading: isUserLoading,
    error: userError,
  } = useQuery({
    queryKey: ["user", userId],
    queryFn: () => fetchUser(userId),
  });

  const {
    data: events,
    isLoading: isEventsLoading,
    error: eventsError,
  } = useQuery({
    queryKey: ["userEvents", user?._id],
    queryFn: () => fetchUserEvents(user?._id || ""),
    enabled: !!user?._id,
  });

  if (isUserLoading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <p>Loading user profile...</p>
      </div>
    );
  }

  if (userError) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <p className="text-red-500">Error loading user profile</p>
      </div>
    );
  }

  return (
    <>
      <section className="profile_container">
        <div className="profile_card">
          <div className="profile_title">
            <h3 className="text-24-black uppercase text-center line-clamp-1">
              {user?.name}
            </h3>
          </div>

          <Image
            src={user?.image || "/default-avatar.png"}
            alt={user?.name || "User avatar"}
            width={220}
            height={220}
            className="profile_image"
          />

          <p className="text-30-extrabold mt-7 text-center">
            @{user?.username}
          </p>
          <p className="mt-1 text-center text-14-normal">
            {user?.bio || "No bio yet"}
          </p>
        </div>

        <div className="flex-1 flex flex-col gap-5 lg:-mt-5">
          <p className="text-30-bold">Events</p>
          <ul className="card_grid-sm">
            {isEventsLoading ? (
              <p>Loading events...</p>
            ) : eventsError ? (
              <p className="text-red-500">Error loading events</p>
            ) : events?.length > 0 ? (
              events.map((event: PostType) => (
                <EventCard key={event._id} post={event} />
              ))
            ) : (
              <p className="no-results">No events were found</p>
            )}
          </ul>
        </div>
      </section>
    </>
  );
};

export default Page;
