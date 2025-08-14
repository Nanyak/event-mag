"use client";
import Image from "next/image";
import Ping from "@/components/Ping";
import SearchForm from "@/components/SearchForm";
import EventCard from "@/components/EventCard";
import { PostType } from "@/components/type";
import useAuth from "../hooks/useAuth";
import Header from "@/components/Header";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useSearchParams, usePathname, useRouter } from "next/navigation";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import CategoryNavBar from "@/components/CategoryNavBar";

async function fetchEvents(categoryId?: string | null) {
  let url = "http://localhost:3001/events";
  if (categoryId) {
    url += `?category=${categoryId}`;
  }
  const res = await fetch(url, { credentials: "include" });
  if (!res.ok) {
    throw new Error("Failed to fetch events");
  }
  return res.json();
}

async function fetchEventsByTitle(title: string, categoryId?: string | null) {
  let url = `http://localhost:3001/events/search?title=${encodeURIComponent(
    title
  )}`;
  if (categoryId) {
    url += `&category=${categoryId}`;
  }
  const res = await fetch(url, { credentials: "include" });
  if (!res.ok) throw new Error("Failed to fetch events");
  return res.json();
}

export default function Home() {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const currentPage = Number(searchParams.get("page")) || 1;
  const itemsPerPage = 6;

  const selectedCategory = searchParams.get("category");
  const searchQuery = searchParams.get("query") || "";

  const {
    data: events,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["events", selectedCategory],
    queryFn: () => fetchEvents(selectedCategory),
  });
  const {
    data: eventsByTitle,
    isLoading: isLoadingByTitle,
    error: errorByTitle,
  } = useQuery({
    queryKey: ["eventsByTitle", searchQuery, selectedCategory],
    queryFn: () => fetchEventsByTitle(searchQuery, selectedCategory),
    enabled: !!searchQuery,
  });
  // Recommendation query
  const { data: recommendedEvents, isLoading: isLoadingRecommend } = useQuery({
    queryKey: ["recommended"],
    queryFn: async () => {
      const res = await fetch("http://localhost:3001/recommend");
      if (!res.ok) throw new Error("Failed to fetch recommendations");
      return res.json();
    },
  });
  console.log(eventsByTitle);
  console.log(events);
  // Sort events by eventDate descending
  const isUpcomingEvent = (eventDate: string) => {
    return new Date(eventDate) > new Date();
  };

  const sortedEvents = events
    ? [...events]
        .filter(
          (event) =>
            isUpcomingEvent(event.eventDate) && event.status === "upcoming"
        )
        .sort(
          (a, b) =>
            new Date(b.eventDate).getTime() - new Date(a.eventDate).getTime()
        )
    : [];

  const sortedSearchedEvents = eventsByTitle
    ? [...eventsByTitle]
        .filter(
          (event) =>
            isUpcomingEvent(event.eventDate) && event.status === "upcoming"
        )
        .sort(
          (a, b) =>
            new Date(b.eventDate).getTime() - new Date(a.eventDate).getTime()
        )
    : [];

  // Filter recommended events to show only upcoming ones
  const upcomingRecommendedEvents = recommendedEvents
    ? recommendedEvents.filter(
        (event: PostType) =>
          isUpcomingEvent(event.eventDate) && event.status === "upcoming"
      )
    : [];

  // Calculate pagination
  const totalPages = sortedEvents
    ? Math.ceil(sortedEvents.length / itemsPerPage)
    : 0;
  const totalSeachedPages = sortedSearchedEvents
    ? Math.ceil(sortedSearchedEvents.length / itemsPerPage)
    : 0;
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentEvents = sortedEvents?.slice(startIndex, endIndex);
  const currentSearchedEvents = sortedSearchedEvents?.slice(
    startIndex,
    endIndex
  );
  const createPageURL = (pageNumber: number | string) => {
    const params = new URLSearchParams(searchParams);
    params.set("page", pageNumber.toString());
    return `${pathname}?${params.toString()}`;
    console.log(process.env.AWS_ACCESS_KEY);
  };

  if (isLoading) {
    return (
      <>
        <section className="pink_container py-[2.5rem] px-[1.5rem] min-h-[530px]">
          <h1 className="heading">Explore interesting events right now</h1>
          <p className="sub-heading !max-w-3xl">
            Find the latest events near you - Concerts, sports, ...
          </p>
          <SearchForm />
        </section>
        <div className="flex justify-center items-center min-h-[400px]">
          <p>Loading events...</p>
        </div>
      </>
    );
  }

  if (error) {
    return (
      <>
        <section className="pink_container py-[2.5rem] px-[1.5rem] min-h-[530px]">
          <h1 className="heading">Explore interesting events right now</h1>

          <p className="sub-heading !max-w-3xl">
            Find the latest events near you - Concerts, sports, ...
          </p>
          <SearchForm />
        </section>
        <div className="flex justify-center items-center min-h-[400px]">
          <p className="text-red-500">
            Error loading events. Please try again later.
          </p>
        </div>
      </>
    );
  }

  return (
    <>
      <section className="pink_container py-[2.5rem] px-[1.5rem] min-h-[530px]">
        <h1 className="heading">Explore interesting events right now</h1>
        <p className="sub-heading !max-w-3xl">
          Find the latest events near you - Concerts, sports, ...
        </p>
        <SearchForm />
      </section>
      <CategoryNavBar />
      {/* Recommended Events Section */}
      <section className="mt-6 mx-20">
        <h2 className="text-xl font-bold mb-4">Recommended for you</h2>
        {isLoadingRecommend ? (
          <div>Loading recommendations...</div>
        ) : upcomingRecommendedEvents &&
          upcomingRecommendedEvents.length > 0 ? (
          <ul className="card_grid">
            {upcomingRecommendedEvents.slice(0, 3).map((post: PostType) => (
              <EventCard key={post._id} post={post} />
            ))}
          </ul>
        ) : (
          <p className="no-results">No upcoming events to recommend.</p>
        )}
      </section>
      {searchParams.get("query") ? (
        <section className="mt-6 mx-20">
          <h2 className="text-xl font-bold mb-4">Search results</h2>
          <ul className="card_grid">
            {currentSearchedEvents?.length > 0 ? (
              currentSearchedEvents.map((post: PostType) => (
                <EventCard key={post._id} post={post} />
              ))
            ) : (
              <p className="no-results">No events were found</p>
            )}
          </ul>
        </section>
      ) : (
        <section className="mt-6 mx-20">
          <h2 className="text-xl font-bold mb-4">All events</h2>
          <ul className="card_grid">
            {currentEvents?.length > 0 ? (
              currentEvents.map((post: PostType) => (
                <EventCard key={post._id} post={post} />
              ))
            ) : (
              <p className="no-results">No events were found</p>
            )}
          </ul>
        </section>
      )}

      <section>
        <Ping />
      </section>
      <section className="flex justify-center mt-8">
        {searchParams.get("query") ? (
          <Pagination>
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious
                  href={currentPage > 1 ? createPageURL(currentPage - 1) : "#"}
                  className={
                    currentPage <= 1 ? "pointer-events-none opacity-50" : ""
                  }
                />
              </PaginationItem>
              {Array.from({ length: totalSeachedPages }, (_, i) => i + 1).map(
                (page) => (
                  <PaginationItem key={page}>
                    <PaginationLink
                      href={createPageURL(page)}
                      isActive={currentPage === page}
                    >
                      {page}
                    </PaginationLink>
                  </PaginationItem>
                )
              )}
              <PaginationItem>
                <PaginationNext
                  href={
                    currentPage < totalSeachedPages
                      ? createPageURL(currentPage + 1)
                      : "#"
                  }
                  className={
                    currentPage >= totalSeachedPages
                      ? "pointer-events-none opacity-50"
                      : ""
                  }
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        ) : (
          <Pagination>
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious
                  href={currentPage > 1 ? createPageURL(currentPage - 1) : "#"}
                  className={
                    currentPage <= 1 ? "pointer-events-none opacity-50" : ""
                  }
                />
              </PaginationItem>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                (page) => (
                  <PaginationItem key={page}>
                    <PaginationLink
                      href={createPageURL(page)}
                      isActive={currentPage === page}
                    >
                      {page}
                    </PaginationLink>
                  </PaginationItem>
                )
              )}
              <PaginationItem>
                <PaginationNext
                  href={
                    currentPage < totalPages
                      ? createPageURL(currentPage + 1)
                      : "#"
                  }
                  className={
                    currentPage >= totalPages
                      ? "pointer-events-none opacity-50"
                      : ""
                  }
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        )}
        {/* <Pagination>
          <PaginationContent>
            <PaginationItem>
              <PaginationPrevious
                href={currentPage > 1 ? createPageURL(currentPage - 1) : "#"}
                className={
                  currentPage <= 1 ? "pointer-events-none opacity-50" : ""
                }
              />
            </PaginationItem>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
              <PaginationItem key={page}>
                <PaginationLink
                  href={createPageURL(page)}
                  isActive={currentPage === page}
                >
                  {page}
                </PaginationLink>
              </PaginationItem>
            ))}
            <PaginationItem>
              <PaginationNext
                href={
                  currentPage < totalPages
                    ? createPageURL(currentPage + 1)
                    : "#"
                }
                className={
                  currentPage >= totalPages
                    ? "pointer-events-none opacity-50"
                    : ""
                }
              />
            </PaginationItem>
          </PaginationContent>
        </Pagination> */}
      </section>
    </>
  );
}
