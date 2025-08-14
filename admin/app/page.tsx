"use client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";
import Image from "next/image";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface Event {
  _id: string;
  title: string;
  eventDate: string;
  location: string;
  image: string;
  totalSold?: number;
  totalRevenue?: number;
  createdAt: string;
}

interface User {
  _id: string;
  name: string;
  email: string;
  username: string;
  image?: string;
  createdAt: string;
}

interface DashboardStats {
  totalEvents: number;
  totalUsers: number;
  totalTicketsSold: number;
  totalRevenue: number;
  recentEvents: Event[];
  topSellingEvents: Event[];
  users: User[];
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<DashboardStats>({
    totalEvents: 0,
    totalUsers: 0,
    totalTicketsSold: 0,
    totalRevenue: 0,
    recentEvents: [],
    topSellingEvents: [],
    users: [],
  });
  const [loading, setLoading] = useState(true);
  const [eventSearch, setEventSearch] = useState("");
  const [eventSort, setEventSort] = useState("createdAt");
  const [eventOrder, setEventOrder] = useState("desc");
  const [userSearch, setUserSearch] = useState("");
  const [userSort, setUserSort] = useState("createdAt");
  const [userOrder, setUserOrder] = useState("desc");

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const queryParams = new URLSearchParams({
          eventSearch,
          eventSort,
          eventOrder,
          userSearch,
          userSort,
          userOrder,
        });
        const res = await fetch(
          `http://localhost:3001/admin/stats?${queryParams}`
        );
        const data = await res.json();
        setStats(data);
      } catch (error) {
        console.error("Error fetching stats:", error);
      } finally {
        setLoading(false);
      }
    };

    const debounceTimer = setTimeout(fetchStats, 300);
    return () => clearTimeout(debounceTimer);
  }, [eventSearch, eventSort, eventOrder, userSearch, userSort, userOrder]);

  if (loading) {
    return (
      <main className="p-8">
        <h1 className="text-2xl font-bold mb-4">Admin Dashboard</h1>
        <div>Loading statistics...</div>
      </main>
    );
  }

  return (
    <main className="p-8">
      <h1 className="text-2xl font-bold mb-4">Admin Dashboard</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <Card className="p-6">
          <h3 className="text-sm font-medium text-gray-500">Total Events</h3>
          <p className="text-2xl font-bold mt-2">{stats.totalEvents}</p>
        </Card>
        <Card className="p-6">
          <h3 className="text-sm font-medium text-gray-500">Total Users</h3>
          <p className="text-2xl font-bold mt-2">{stats.totalUsers}</p>
        </Card>
        <Card className="p-6">
          <h3 className="text-sm font-medium text-gray-500">Tickets Sold</h3>
          <p className="text-2xl font-bold mt-2">{stats.totalTicketsSold}</p>
        </Card>
        <Card className="p-6">
          <h3 className="text-sm font-medium text-gray-500">Total Revenue</h3>
          <p className="text-2xl font-bold mt-2">
            {stats.totalRevenue.toLocaleString()} ₫
          </p>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="p-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold">Recent Events</h2>
            <div className="flex gap-2">
              <Input
                placeholder="Search events..."
                value={eventSearch}
                onChange={(e) => setEventSearch(e.target.value)}
                className="w-48"
              />
              <Select value={eventSort} onValueChange={setEventSort}>
                <SelectTrigger className="w-32">
                  <SelectValue placeholder="Sort by" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="createdAt">Date</SelectItem>
                  <SelectItem value="title">Title</SelectItem>
                  <SelectItem value="eventDate">Event Date</SelectItem>
                </SelectContent>
              </Select>
              <Button
                variant="outline"
                onClick={() =>
                  setEventOrder(eventOrder === "desc" ? "asc" : "desc")
                }
              >
                {eventOrder === "desc" ? "↓" : "↑"}
              </Button>
            </div>
          </div>
          <div className="space-y-4">
            {stats.recentEvents.length === 0 ? (
              <p className="text-gray-500">No recent events</p>
            ) : (
              stats.recentEvents.map((event) => (
                <div
                  key={event._id}
                  className="flex items-center gap-4 p-2 hover:bg-gray-50 rounded"
                >
                  <div className="relative w-16 h-16 flex-shrink-0">
                    <Image
                      src={event.image}
                      alt={event.title}
                      fill
                      className="object-cover rounded"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-medium truncate">{event.title}</h3>
                    <p className="text-sm text-gray-500">
                      {new Date(event.eventDate).toLocaleDateString()}
                    </p>
                    <p className="text-sm text-gray-500 truncate">
                      {event.location}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold">Recent Users</h2>
            <div className="flex gap-2">
              <Input
                placeholder="Search users..."
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                className="w-48"
              />
              <Select value={userSort} onValueChange={setUserSort}>
                <SelectTrigger className="w-32">
                  <SelectValue placeholder="Sort by" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="createdAt">Date</SelectItem>
                  <SelectItem value="name">Name</SelectItem>
                  <SelectItem value="username">Username</SelectItem>
                </SelectContent>
              </Select>
              <Button
                variant="outline"
                onClick={() =>
                  setUserOrder(userOrder === "desc" ? "asc" : "desc")
                }
              >
                {userOrder === "desc" ? "↓" : "↑"}
              </Button>
            </div>
          </div>
          <div className="space-y-4">
            {stats.users.length === 0 ? (
              <p className="text-gray-500">No users found</p>
            ) : (
              stats.users.map((user) => (
                <div
                  key={user._id}
                  className="flex items-center gap-4 p-2 hover:bg-gray-50 rounded"
                >
                  <div className="relative w-16 h-16 flex-shrink-0">
                    <Image
                      src={user.image || "/default-avatar.png"}
                      alt={user.name}
                      fill
                      className="object-cover rounded-full"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-medium truncate">{user.name}</h3>
                    <p className="text-sm text-gray-500 truncate">
                      {user.email}
                    </p>
                    <p className="text-sm text-gray-500">@{user.username}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    </main>
  );
}
