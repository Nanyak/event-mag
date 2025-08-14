"use client";
import Link from "next/link";
import Image from "next/image";
import Header from "@/components/Header";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { formatDate } from "@/lib/utils";
import { useEffect, useRef, useState } from "react";
import { getUserData, setUserData } from "@/app/utils/cookies";
interface Ticket {
  _id: string;
  name: string;
  price: number;
  quantity: {
    total: number;
    available: number;
    sold: number;
  };
  status: string;
}

interface SelectedTicket {
  ticketId: string;
  quantity: number;
  price: number;
}

async function fetchEvent(id: string, userId?: string) {
  let url = `http://localhost:3001/events/${id}`;
  if (userId) {
    url += `?userId=${userId}`;
  }
  const res = await fetch(url, {
    credentials: "include",
  });
  if (!res.ok) {
    throw new Error("Failed to fetch event");
  }
  return res.json();
}

async function refreshToken() {
  const res = await fetch("http://localhost:3001/auth/refresh", {
    credentials: "include",
  });
  if (!res.ok) {
    throw new Error("Failed to refresh token");
  }
  return res.json();
}

async function incrementViews(id: string) {
  const userData = getUserData();
  if (userData) {
    console.log("User data found:", userData);
    // First try to refresh the token
    await refreshToken();
    //refresh the user data
    setUserData(userData);
    // Then make the view increment request
    const res = await fetch(`http://localhost:3001/events/${id}/views`, {
      method: "POST",
      credentials: "include",
    });
    if (!res.ok) {
      throw new Error("Failed to increment views");
    }
    return res.json();
  } else {
    console.log("No user data found");
  }
}
async function fetchTicket(eventId: string) {
  const res = await fetch(`http://localhost:3001/tickets/${eventId}`, {
    credentials: "include",
  });
  if (!res.ok) {
    throw new Error("Failed to fetch tickets");
  }
  return res.json();
}

export default function EventPage() {
  const user = getUserData();
  const router = useRouter();
  const params = useParams();
  const eventId = params.id as string;
  const hasIncremented = useRef(false);
  const [selectedTickets, setSelectedTickets] = useState<SelectedTicket[]>([]);

  // Countdown timer logic
  const searchParams = useSearchParams();
  const expiresAtParam = searchParams.get("expiresAt");
  const [remaining, setRemaining] = useState<number | null>(null);

  // Draggable timer state
  const [timerPos, setTimerPos] = useState({
    x: typeof window !== "undefined" ? window.innerWidth / 2 - 90 : 0,
    y: 32,
  }); // 90 is half minWidth, 32px = top-4
  const [dragging, setDragging] = useState(false);
  const dragOffset = useRef({ x: 0, y: 0 });

  const userId = user?._id;

  const {
    data: event,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["event", eventId, userId],
    queryFn: () => fetchEvent(eventId, userId),
  });

  const {
    data: tickets,
    isLoading: ticketsLoading,
    error: ticketsError,
  } = useQuery({
    queryKey: ["tickets", eventId],
    queryFn: () => fetchTicket(eventId),
  });

  const { mutate: createPurchase, isPending } = useMutation({
    mutationFn: async () => {
      const res = await fetch("http://localhost:3001/purchases", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          userId: user?._id,
          eventId,
          tickets: selectedTickets,
        }),
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message || "Failed to create purchase");
      }
      const purchase = await res.json();
      console.log(purchase);

      // Create VNPay payment
      const vnpayRes = await fetch(
        "http://localhost:3001/vnpay/create-vnpay-qr",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            purchaseId: purchase._id,
            amount: purchase.totalPrice,
            orderInfo: `Payment for purchase ${purchase._id}`,
          }),
        }
      );

      if (!vnpayRes.ok) {
        throw new Error("Failed to create VNPay payment");
      }

      const vnpayData = await vnpayRes.json();
      window.location.href = vnpayData.data.paymentUrl;
      return purchase;
    },
    onError: (error) => {
      console.error("Failed to create purchase:", error);
      // router.push("/auth/login");
    },
  });

  useEffect(() => {
    if (eventId && !hasIncremented.current) {
      hasIncremented.current = true;
      incrementViews(eventId).catch((err) => {
        console.error("Failed to increment views:", err);
      });
    }
  }, [eventId]);

  useEffect(() => {
    if (!expiresAtParam) return;
    const expiresAt = parseInt(expiresAtParam, 10);
    const update = () => {
      const now = Date.now();
      const diff = Math.max(0, Math.floor((expiresAt - now) / 1000));
      setRemaining(diff);
      if (diff <= 0) {
        router.push("/"); // Redirect to homepage
      }
    };
    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [expiresAtParam, router]);

  const handleTicketQuantityChange = (ticketId: string, quantity: number) => {
    setSelectedTickets((prev) =>
      prev.map((t: SelectedTicket) =>
        t.ticketId === ticketId ? { ...t, quantity } : t
      )
    );
  };

  const handleAddTicket = (ticketId: string) => {
    const ticket = tickets?.find((t: Ticket) => t._id === ticketId);
    if (
      ticket &&
      !selectedTickets.some((t: SelectedTicket) => t.ticketId === ticketId)
    ) {
      setSelectedTickets((prev) => [
        ...prev,
        {
          ticketId,
          quantity: 1,
          price: ticket.price,
        },
      ]);
    }
  };

  const handleRemoveTicket = (ticketId: string) => {
    setSelectedTickets((prev) => prev.filter((t) => t.ticketId !== ticketId));
  };

  const calculateTotal = () => {
    return selectedTickets.reduce(
      (total, ticket) => total + ticket.price * ticket.quantity,
      0
    );
  };

  // Timer visual settings
  const totalSeconds = expiresAtParam
    ? Math.floor((parseInt(expiresAtParam, 10) - Date.now()) / 1000)
    : 0;
  const percent =
    remaining !== null && totalSeconds > 0
      ? (remaining / totalSeconds) * 100
      : 0;
  const timerColor =
    remaining !== null && remaining <= 30
      ? "#ef4444" // red for last 30s
      : "#f59e42"; // orange otherwise

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    setDragging(true);
    dragOffset.current = {
      x: e.clientX - timerPos.x,
      y: e.clientY - timerPos.y,
    };
  };

  useEffect(() => {
    if (!dragging) return;
    const handleMouseMove = (e: MouseEvent) => {
      setTimerPos({
        x: e.clientX - dragOffset.current.x,
        y: Math.max(0, e.clientY - dragOffset.current.y),
      });
    };
    const handleMouseUp = () => setDragging(false);
    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [dragging, timerPos]);

  if (isLoading) {
    return (
      <div className="flex justify-center items-center min-h-[400px]">
        <p>Loading event...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex justify-center items-center min-h-[400px]">
        <p className="text-red-500">
          Error loading event. Please try again later.
        </p>
      </div>
    );
  }

  if (!event) {
    return (
      <div className="flex justify-center items-center min-h-[400px]">
        <p>Event not found</p>
      </div>
    );
  }

  return (
    <>
      {/* Draggable Countdown Timer (only if expiresAt is present) */}
      {remaining !== null && (
        <div
          style={{
            position: "fixed",
            left: timerPos.x,
            top: timerPos.y,
            cursor: dragging ? "grabbing" : "grab",
            zIndex: 50,
            background: "rgba(255,255,255,0.95)",
            borderRadius: "1.5rem",
            boxShadow: "0 2px 16px 0 rgba(0,0,0,0.10)",
            padding: "0.5rem 2rem",
            minWidth: "180px",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            userSelect: "none",
          }}
          onMouseDown={handleMouseDown}
        >
          <div className="relative w-20 h-20 flex items-center justify-center">
            <svg className="absolute top-0 left-0" width="80" height="80">
              <circle
                cx="40"
                cy="40"
                r="35"
                stroke="#e5e7eb"
                strokeWidth="8"
                fill="none"
              />
              <circle
                cx="40"
                cy="40"
                r="35"
                stroke={timerColor}
                strokeWidth="8"
                fill="none"
                strokeDasharray={220}
                strokeDashoffset={220 - (220 * percent) / 100}
                strokeLinecap="round"
                style={{ transition: "stroke-dashoffset 1s linear" }}
              />
            </svg>
            <span className="text-3xl font-extrabold text-gray-800 z-10">
              {remaining}
            </span>
          </div>
          <span className="mt-1 text-base font-medium text-gray-600 tracking-wide">
            seconds left to purchase
          </span>
        </div>
      )}
      <section className="pink_container !min-h-[230px]">
        <p className="tag">{formatDate(event.createdAt)}</p>
        <h1 className="heading">{event.title}</h1>
        <p className="sub-heading !max-w-5xl"></p>
      </section>

      <section className="section_container">
        <img
          src={event.image}
          alt="thumbnail"
          className="w-full h-auto rounded-xl"
        />
        <div className="space-y-5 mt-10 max-w-4xl mx-auto">
          <div className="flex-between gap-5">
            <Link
              href={`/user/${event.author._id}`}
              className="flex gap-2 items-center mb-3"
            >
              <Image
                src={event.author.image || "/logo.png"}
                alt={event.author.name}
                width={64}
                height={64}
                className="rounded-full drop-shadow-lg"
              />
              <div>
                <p className="text-20-medium">{event.author.name}</p>
                <p className="text-16-medium !text-black-300">
                  @{event.author.username}
                </p>
              </div>
            </Link>
            <p className="category-tag">{event.category.name}</p>
          </div>
          <h3 className="text-30-bold">Event Details</h3>
          <p className="text-16-medium !text-black-300">{event.description}</p>
        </div>
      </section>

      {/* Buy Ticket Section */}
      <section className="section_container mt-8">
        <div className="max-w-2xl mx-auto bg-white rounded-xl shadow-md p-6">
          <h2 className="text-24-bold mb-4">Buy Tickets</h2>
          {tickets && tickets.length > 0 && (
            <div className="mb-4">
              <div className="text-sm font-semibold text-gray-700 mb-1">
                Tickets left per type:
              </div>
              <ul className="flex flex-wrap gap-2">
                {tickets.map((ticket: Ticket) => (
                  <li
                    key={ticket._id}
                    className="bg-gray-100 rounded px-2 py-1 text-xs text-gray-800"
                  >
                    {ticket.name}: {ticket.quantity?.available ?? 0} left
                  </li>
                ))}
              </ul>
            </div>
          )}
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              createPurchase();
            }}
          >
            {/* Selected Tickets */}
            {selectedTickets.length > 0 && (
              <div className="space-y-4">
                {selectedTickets.map((selectedTicket) => {
                  const ticket = tickets?.find(
                    (t: Ticket) => t._id === selectedTicket.ticketId
                  );
                  return (
                    <div
                      key={selectedTicket.ticketId}
                      className="flex items-center gap-4 p-4 border rounded-lg"
                    >
                      <div className="flex-1">
                        <p className="font-medium">{ticket?.name}</p>
                        <p className="text-sm text-gray-500">
                          {ticket?.price?.toLocaleString()} ₫ each
                        </p>
                      </div>
                      <input
                        type="number"
                        min="1"
                        max="10"
                        className="w-24 border rounded px-3 py-2"
                        value={selectedTicket.quantity}
                        onChange={(e) =>
                          handleTicketQuantityChange(
                            selectedTicket.ticketId,
                            Number(e.target.value)
                          )
                        }
                      />
                      <button
                        type="button"
                        onClick={() =>
                          handleRemoveTicket(selectedTicket.ticketId)
                        }
                        className="text-red-500 hover:text-red-700"
                      >
                        Remove
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Add Ticket Dropdown */}
            {tickets && selectedTickets.length < tickets.length && (
              <div>
                <label htmlFor="addTicket" className="block font-medium mb-1">
                  {selectedTickets.length === 0
                    ? "Select Ticket Type"
                    : "Add Another Ticket"}
                </label>
                <select
                  id="addTicket"
                  className="w-full border rounded px-3 py-2"
                  onChange={(e) => handleAddTicket(e.target.value)}
                  value=""
                >
                  <option value="">Select a ticket type</option>
                  {tickets
                    .filter(
                      (ticket: Ticket) =>
                        !selectedTickets.some(
                          (t: SelectedTicket) => t.ticketId === ticket._id
                        )
                    )
                    .map((ticket: Ticket) => (
                      <option key={ticket._id} value={ticket._id}>
                        {ticket.name} - {ticket.price?.toLocaleString()} ₫
                      </option>
                    ))}
                </select>
              </div>
            )}

            {selectedTickets.length > 0 && (
              <div className="flex items-center gap-4">
                <span className="font-bold">Total:</span>
                <span className="text-primary">
                  {calculateTotal().toLocaleString()} ₫
                </span>
              </div>
            )}

            <button
              type="submit"
              disabled={isPending || selectedTickets.length === 0}
              className="bg-pink-500 hover:bg-pink-600 text-white font-bold py-2 px-6 rounded transition-colors disabled:opacity-50"
            >
              {isPending ? "Processing..." : "Buy Now"}
            </button>
          </form>
        </div>
      </section>
    </>
  );
}
