"use client";
import { useQuery } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import EventCard from "@/components/organizer/EventCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { EventType } from "@/components/type";
import { getUserData } from "@/app/utils/cookies";
import Sidebar from "@/components/organizer/Sidebar";

export default function OrganizerEventsPage() {
  const [search, setSearch] = useState("");
  const [userId, setUserId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string | null>(null);

  useEffect(() => {
    const user = getUserData();
    setUserId(user?._id || null);
  }, []);

  const EVENTS_API = userId
    ? `http://localhost:3001/events/user/${userId}`
    : null;

  const {
    data: events = [],
    isLoading,
    error,
  } = useQuery<EventType[]>({
    queryKey: ["organizer-events", userId],
    queryFn: async () => {
      if (!EVENTS_API) return [];
      const res = await fetch(EVENTS_API, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch events");
      return res.json();
    },
    enabled: !!EVENTS_API,
  });

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />
      <main className="flex-1 p-8 overflow-y-auto">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
          <h1 className="text-2xl font-bold">My Events</h1>
          <div className="flex gap-2">
            <Input
              placeholder="Search events"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-64"
            />
            <Button
              variant={!statusFilter ? "default" : "outline"}
              onClick={() => setStatusFilter(null)}
            >
              All
            </Button>
            <Button
              variant={statusFilter === "upcoming" ? "default" : "outline"}
              onClick={() => setStatusFilter("upcoming")}
            >
              Upcoming
            </Button>
            <Button
              variant={statusFilter === "past" ? "default" : "outline"}
              onClick={() => setStatusFilter("past")}
            >
              Past
            </Button>
            <Button
              variant={statusFilter === "pending" ? "default" : "outline"}
              onClick={() => setStatusFilter("pending")}
            >
              Pending
            </Button>
            <Button
              variant={statusFilter === "draft" ? "default" : "outline"}
              onClick={() => setStatusFilter("draft")}
            >
              Draft
            </Button>
          </div>
        </div>
        {isLoading && <div>Loading...</div>}
        {error && <div className="text-red-500">Error: {error.message}</div>}
        <div>
          {events
            .filter(
              (event: EventType) =>
                !!event._id &&
                event.title.toLowerCase().includes(search.toLowerCase()) &&
                (!statusFilter || event.status === statusFilter)
            )
            .map((event: EventType) => (
              <EventCard
                key={event._id}
                id={event._id as string | number}
                title={event.title}
                date={event.date}
                location={event.location}
                image={event.image}
                status={event.status}
              />
            ))}
        </div>
      </main>
    </div>
  );
}
