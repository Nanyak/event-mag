"use client";
import Image from "next/image";
import { UserType, PostType } from "@/components/type";
import EventCard from "@/components/EventCard";
import { getUserData } from "@/app/utils/cookies";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Calendar, Ticket, Users } from "lucide-react";
import { Tabs, TabsList, TabsTrigger } from "@radix-ui/react-tabs";
import TicketView from "@/components/TicketView";
import type { PurchaseType } from "@/components/type";
const Page = () => {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<UserType | null>(null);
  const [activeTab, setActiveTab] = useState("upcoming");
  const router = useRouter();
  const [showModal, setShowModal] = useState(false);
  const [selectedPurchase, setSelectedPurchase] = useState<PurchaseType | null>(
    null
  );
  useEffect(() => {
    const userData = getUserData();
    if (userData) {
      setUser(userData);
    } else {
      router.push("/auth/login");
    }
  }, [router]);
  const {
    data: purchases,
    isLoading: purchasesLoading,
    error: purchasesError,
  } = useQuery({
    queryKey: ["purchases", user?._id],
    queryFn: async () => {
      if (!user?._id) return [];
      const res = await fetch(
        `http://localhost:3001/purchases/user/${user._id}`,
        {
          credentials: "include",
        }
      );
      if (!res.ok) {
        throw new Error("Failed to fetch purchases");
      }
      return res.json();
    },
    enabled: !!user?._id,
  });
  const { mutate: cancelPurchase } = useMutation({
    mutationFn: async () => {
      const res = await fetch(
        `http://localhost:3001/purchases/${selectedPurchase?._id}`,
        {
          method: "PUT",
          credentials: "include",
        }
      );
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message || "Failed to cancel purchase");
      }
      return res.json();
    },
    onSuccess: () => {
      setSelectedPurchase(null);
      setShowModal(false);
      queryClient.invalidateQueries({ queryKey: ["purchases", user?._id] });
    },
  });

  if (!user) {
    return <div>Loading...</div>;
  }

  const mappedPurchases = (purchases ?? []).map((purchase: PurchaseType) => {
    const eventDate = new Date(purchase.eventId.eventDate);
    const now = new Date();
    const twelveHoursMs = 12 * 60 * 60 * 1000;
    const isPast =
      eventDate.getTime() < now.getTime() - twelveHoursMs ||
      purchase.checked === true;

    let status = purchase.status;
    if (status === "confirmed") status = isPast ? "past" : "upcoming";
    if (status === "cancelled") status = "cancelled";
    if (status !== "cancelled" && isPast) status = "past";
    if (status !== "cancelled" && !isPast) status = "upcoming";
    return {
      ...purchase,
      status,
    };
  });
  const handleViewTicket = (purchase: PurchaseType) => {
    console.log("Selected Purchase:", purchase);
    setSelectedPurchase(purchase);
    setShowModal(true);
  };
  const filteredPurchases: PurchaseType[] =
    activeTab === "all"
      ? mappedPurchases
      : mappedPurchases.filter(
          (purchase: PurchaseType) => purchase.status === activeTab
        );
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
          <p className="text-30-bold">Tickets</p>
          <div className="flex-1 flex">
            <Tabs
              defaultValue="upcoming"
              className="w-full"
              onValueChange={setActiveTab}
            >
              <TabsList>
                <TabsTrigger value="upcoming" className="mr-3">
                  Upcoming
                </TabsTrigger>
                <TabsTrigger value="past" className="mr-3">
                  Past
                </TabsTrigger>
                <TabsTrigger value="cancelled" className="mr-3">
                  Cancelled
                </TabsTrigger>
                <TabsTrigger value="all" className="mr-3">
                  All Tickets
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
          <div className="min-h-[600px]">
            {filteredPurchases.map((purchase: PurchaseType) => (
              <Card key={purchase._id} className="overflow-hidden relative">
                <div className={`absolute h-full w-1 `} />

                <CardContent className="pt-6 pl-6">
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <h3 className="font-semibold text-lg mb-1">
                        {purchase.eventId.title}
                      </h3>
                      <div className="flex items-center text-muted-foreground text-sm">
                        <Calendar className="h-4 w-4 mr-1" />
                        <span>
                          {new Date(purchase.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                    </div>

                    <Badge
                      className={
                        purchase.status === "upcoming"
                          ? "bg-green-500"
                          : purchase.status === "past"
                          ? "bg-gray-400"
                          : "bg-red-500"
                      }
                    >
                      {purchase.status.charAt(0).toUpperCase() +
                        purchase.status.slice(1)}
                    </Badge>
                  </div>

                  <div className="flex flex-wrap gap-4 mt-4">
                    {purchase.tickets.map((ticket, index) => (
                      <div key={index} className="flex items-center">
                        <Ticket className="h-4 w-4 text-muted-foreground mr-1" />
                        <span className="text-sm font-medium">
                          {ticket.ticketId.name} ({ticket.quantity})
                        </span>
                      </div>
                    ))}

                    <div className="flex items-center">
                      <span className="text-sm font-bold text-primary">
                        {purchase.totalPrice.toLocaleString()} ₫
                      </span>
                    </div>
                  </div>
                </CardContent>

                <CardFooter className="justify-end gap-2 pt-0">
                  {purchase.status === "upcoming" && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleViewTicket(purchase)}
                    >
                      View Details
                    </Button>
                  )}
                  {purchase.status === "past" && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleViewTicket(purchase)}
                    >
                      View Details
                    </Button>
                  )}
                  {purchase.status === "upcoming" && (
                    <Button variant="secondary" size="sm">
                      Download
                    </Button>
                  )}
                </CardFooter>
              </Card>
            ))}
          </div>
        </div>
      </section>
      {/* TicketView Modal */}
      {showModal && selectedPurchase && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
          <div className="bg-white rounded-lg shadow-lg max-w-lg w-full relative">
            <button
              className="absolute top-2 right-2 text-gray-500 hover:text-gray-800 text-2xl"
              onClick={() => setShowModal(false)}
              aria-label="Close"
            >
              ×
            </button>
            <TicketView
              event={{
                title: selectedPurchase.eventId.title,
                date: selectedPurchase.createdAt,
                location: selectedPurchase.eventId.location,
                eventDate: selectedPurchase.eventId.eventDate,
              }}
              ticket={{
                status: selectedPurchase.status,
                eventId: selectedPurchase.eventId,
                tickets: selectedPurchase.tickets,
                totalPrice: selectedPurchase.totalPrice,
                qrToken: selectedPurchase.qrToken,
                createdAt: selectedPurchase.createdAt,
              }}
              cancelPurchase={async () => {
                cancelPurchase();
              }}
            />
          </div>
        </div>
      )}
    </>
  );
};

export default Page;
