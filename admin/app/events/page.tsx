"use client";
import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type Author = {
  _id: string;
  name: string;
  username: string;
  image?: string;
};

type Category = {
  _id: string;
  name: string;
};

type Event = {
  createdAt: string;
  eventDate: string;
  location: string;
  views: number;
  author: Author;
  _id: string;
  description: string;
  image: string;
  category: { _id: string; name: string };
  title: string;
  status: "pending" | "upcoming" | "past";
};

const emptyEvent: Partial<Event> = {
  title: "",
  category: { _id: "", name: "" },
  description: "",
  image: "",
  eventDate: "",
  location: "",
  author: { _id: "", name: "", username: "" },
  createdAt: "",
  status: "pending",
};

// Ticket type
interface Ticket {
  _id?: string;
  name: string;
  price: number;
  quantity: {
    total: number;
    available: number;
    sold: number;
  };
}

export default function EventsPage() {
  const [events, setEvents] = useState<Event[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<Partial<Event> | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [ticketModalOpen, setTicketModalOpen] = useState(false);
  const [editingTicket, setEditingTicket] = useState<Ticket | null>(null);
  const [editingTicketIndex, setEditingTicketIndex] = useState<number | null>(
    null
  );
  const [ticketError, setTicketError] = useState("");
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("createdAt");
  const [sortOrder, setSortOrder] = useState("desc");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  // Fetch categories
  useEffect(() => {
    fetch("http://localhost:3001/events/categories/getAll")
      .then((res) => res.json())
      .then((data) => setCategories(data))
      .catch((err) => console.error("Error fetching categories:", err));
  }, []);

  const fetchEvents = async () => {
    setLoading(true);
    try {
      const queryParams = new URLSearchParams({
        search,
        sortBy,
        sortOrder,
        status: statusFilter !== "all" ? statusFilter : "",
      });
      const res = await fetch(
        `http://localhost:3001/admin/events?${queryParams}`,
        {
          credentials: "include",
        }
      );
      const data = await res.json();
      setEvents(data);
    } catch (error) {
      console.error("Error fetching events:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const debounceTimer = setTimeout(fetchEvents, 300);
    return () => clearTimeout(debounceTimer);
  }, [search, sortBy, sortOrder, statusFilter]);

  // Fetch tickets when editing an event
  useEffect(() => {
    if (modalOpen && editingEvent?._id) {
      fetch(`http://localhost:3001/admin/tickets/${editingEvent._id}`)
        .then((res) => res.json())
        .then((data) => setTickets(data || []));
    } else if (modalOpen) {
      setTickets([]);
    }
  }, [modalOpen, editingEvent]);

  function openAddModal() {
    setEditingEvent({ ...emptyEvent });
    setModalOpen(true);
  }
  function openEditModal(event: Event) {
    setEditingEvent({ ...event });
    setModalOpen(true);
  }
  function closeModal() {
    setEditingEvent(null);
    setModalOpen(false);
  }
  function handleInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    if (!editingEvent) return;
    setEditingEvent({ ...editingEvent, [e.target.name]: e.target.value });
  }

  // Ticket handlers
  function openAddTicketModal() {
    setEditingTicket({
      _id: "",
      name: "",
      price: 0,
      quantity: { total: 0, available: 0, sold: 0 },
    });
    setEditingTicketIndex(null);
    setTicketModalOpen(true);
    setTicketError("");
  }
  function openEditTicketModal(idx: number) {
    setEditingTicket({ ...tickets[idx] });
    setEditingTicketIndex(idx);
    setTicketModalOpen(true);
    setTicketError("");
  }
  function closeTicketModal() {
    setEditingTicket(null);
    setEditingTicketIndex(null);
    setTicketModalOpen(false);
    setTicketError("");
  }
  function handleTicketChange(e: React.ChangeEvent<HTMLInputElement>) {
    if (!editingTicket) return;
    const { name, value } = e.target;
    if (name === "total") {
      const total = Number(value);
      setEditingTicket({
        ...editingTicket,
        quantity: {
          total,
          available: total,
          sold: 0,
        },
      });
    } else {
      setEditingTicket({ ...editingTicket, [name]: value });
    }
  }
  async function handleSaveTicket() {
    if (!editingTicket?.name || editingTicket.price === undefined) {
      setTicketError("Ticket name and price are required");
      return;
    }
    if (editingEvent?._id) {
      // Editing existing event: POST or PUT to backend
      if (editingTicket._id) {
        // Update existing ticket
        await fetch(
          `http://localhost:3001/admin/tickets/${editingTicket._id}`,
          {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              name: editingTicket.name,
              price: editingTicket.price,
              quantity: editingTicket.quantity,
              eventId: editingEvent._id,
              userId: "6847532cb74b8575ed87a861",
            }),
          }
        );
      } else {
        // Create new ticket
        await fetch("http://localhost:3001/admin/tickets", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: editingTicket.name,
            price: editingTicket.price,
            quantity: editingTicket.quantity,
            eventId: editingEvent._id,
            userId: "6847532cb74b8575ed87a861",
          }),
        });
      }
      // Refetch tickets
      fetch(`http://localhost:3001/admin/tickets/${editingEvent._id}`)
        .then((res) => res.json())
        .then((data) => setTickets(data || []));
    } else {
      // Creating new event: manage tickets in local state
      let newTickets = [...tickets];
      if (editingTicketIndex !== null) {
        newTickets[editingTicketIndex] = editingTicket;
      } else {
        newTickets.push(editingTicket);
      }
      setTickets(newTickets);
    }
    closeTicketModal();
  }
  async function handleDeleteTicket(idx: number) {
    if (editingEvent?._id && tickets[idx]._id) {
      await fetch(`http://localhost:3001/admin/tickets/${tickets[idx]._id}`, {
        method: "DELETE",
      });
      // Refetch tickets
      fetch(`http://localhost:3001/admin/tickets/${editingEvent._id}`)
        .then((res) => res.json())
        .then((data) => setTickets(data || []));
    } else {
      setTickets(tickets.filter((_, i) => i !== idx));
    }
  }

  async function handleSave() {
    if (!editingEvent) return;
    if (editingEvent._id) {
      await fetch(`http://localhost:3001/admin/events/${editingEvent._id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editingEvent),
        credentials: "include",
      });
      closeModal();
      fetchEvents();
    } else {
      const { createdAt, ...rest } = editingEvent;
      const eventPayload = {
        ...rest,
        userId: "6847532cb74b8575ed87a861",
      };
      const res = await fetch("http://localhost:3001/admin/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(eventPayload),
        credentials: "include",
      });
      const createdEvent = await res.json();
      // After event is created, POST tickets
      for (const ticket of tickets) {
        await fetch("http://localhost:3001/admin/tickets", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: ticket.name,
            price: ticket.price,
            quantity: ticket.quantity,
            eventId: createdEvent._id,
            userId: "6847532cb74b8575ed87a861",
          }),
        });
      }
      closeModal();
      fetchEvents();
    }
  }

  function openDeleteModal(id: string) {
    setSelectedId(id);
    setDeleteOpen(true);
  }
  function closeDeleteModal() {
    setSelectedId(null);
    setDeleteOpen(false);
  }
  async function handleDelete() {
    if (!selectedId) return;
    await fetch(`http://localhost:3001/admin/events/${selectedId}`, {
      method: "DELETE",
      credentials: "include",
    });
    closeDeleteModal();
    fetchEvents();
  }

  return (
    <div className="container mx-auto py-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Events Management</h1>
        <Button onClick={openAddModal}>Add Event</Button>
      </div>

      {/* Search and Sort */}
      <div className="flex gap-4 mb-6">
        <Input
          placeholder="Search events..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-sm"
        />
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Filter by status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Events</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="upcoming">Upcoming</SelectItem>
            <SelectItem value="past">Past</SelectItem>
          </SelectContent>
        </Select>
        <Select value={sortBy} onValueChange={setSortBy}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Sort by" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="createdAt">Created Date</SelectItem>
            <SelectItem value="eventDate">Event Date</SelectItem>
            <SelectItem value="title">Title</SelectItem>
          </SelectContent>
        </Select>
        <Select value={sortOrder} onValueChange={setSortOrder}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Sort order" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="asc">Ascending</SelectItem>
            <SelectItem value="desc">Descending</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Events Table */}
      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Image</TableHead>
              <TableHead>Title</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Event Date</TableHead>
              <TableHead>Location</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Views</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {events.map((event) => (
              <TableRow key={event._id}>
                <TableCell>
                  {event.image && (
                    <img
                      src={event.image}
                      alt={event.title}
                      className="w-16 h-16 object-cover rounded-md"
                    />
                  )}
                </TableCell>
                <TableCell>{event.title}</TableCell>
                <TableCell>{event.category.name}</TableCell>
                <TableCell>
                  {new Date(event.eventDate).toLocaleDateString()}
                </TableCell>
                <TableCell>{event.location}</TableCell>
                <TableCell>
                  <span
                    className={`px-2 py-1 rounded-full text-xs ${
                      event.status === "upcoming"
                        ? "bg-green-100 text-green-800"
                        : event.status === "pending"
                        ? "bg-yellow-100 text-yellow-800"
                        : "bg-gray-100 text-gray-800"
                    }`}
                  >
                    {event.status}
                  </span>
                </TableCell>
                <TableCell>{event.views}</TableCell>
                <TableCell>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openEditModal(event)}
                    >
                      Edit
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => openDeleteModal(event._id)}
                    >
                      Delete
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingEvent?._id ? "Edit Event" : "Add Event"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-2">
            <div>
              <label className="block mb-1 font-medium">Event Title</label>
              <Input
                name="title"
                placeholder="Event Title"
                value={editingEvent?.title || ""}
                onChange={handleInputChange}
              />
            </div>
            <div>
              <label className="block mb-1 font-medium">Category</label>
              <Select
                value={editingEvent?.category?._id || ""}
                onValueChange={(value) => {
                  const selectedCategory = categories.find(
                    (cat) => cat._id === value
                  );
                  setEditingEvent((prev) =>
                    prev
                      ? {
                          ...prev,
                          category: selectedCategory || { _id: "", name: "" },
                        }
                      : null
                  );
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((category) => (
                    <SelectItem key={category._id} value={category._id}>
                      {category.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="block mb-1 font-medium">Description</label>
              <Input
                name="description"
                placeholder="Description"
                value={editingEvent?.description || ""}
                onChange={handleInputChange}
              />
            </div>
            <div>
              <label className="block mb-1 font-medium">Image URL</label>
              <Input
                name="image"
                placeholder="Image URL"
                value={editingEvent?.image || ""}
                onChange={handleInputChange}
              />
            </div>
            <div>
              <label className="block mb-1 font-medium">Event Date</label>
              <Input
                name="eventDate"
                type="datetime-local"
                placeholder="Event Date"
                value={editingEvent?.eventDate || ""}
                onChange={handleInputChange}
              />
            </div>
            <div>
              <label className="block mb-1 font-medium">Location</label>
              <Input
                name="location"
                placeholder="Location"
                value={editingEvent?.location || ""}
                onChange={handleInputChange}
              />
            </div>
            <div>
              <label className="block mb-1 font-medium">Status</label>
              <Select
                value={editingEvent?.status || "pending"}
                onValueChange={(value) =>
                  setEditingEvent((prev) =>
                    prev ? { ...prev, status: value as Event["status"] } : null
                  )
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="upcoming">Upcoming</SelectItem>
                  <SelectItem value="past">Past</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <h3 className="font-semibold mt-4 mb-2">Tickets</h3>
            <Button type="button" onClick={openAddTicketModal} className="mb-2">
              Add Ticket
            </Button>
            {tickets.length === 0 && (
              <div className="text-gray-400">No tickets yet.</div>
            )}
            {tickets.length > 0 && (
              <table className="w-full text-left border-collapse mb-4">
                <thead>
                  <tr className="border-b">
                    <th className="py-2">Name</th>
                    <th className="py-2">Price</th>
                    <th className="py-2">Total</th>
                    <th className="py-2">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {tickets.map((ticket, idx) => (
                    <tr key={ticket._id || idx} className="border-b">
                      <td className="py-2">{ticket.name}</td>
                      <td className="py-2">{ticket.price}</td>
                      <td className="py-2">{ticket.quantity?.total ?? 0}</td>
                      <td className="py-2">
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => openEditTicketModal(idx)}
                          className="mr-2"
                        >
                          Edit
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="destructive"
                          onClick={() => handleDeleteTicket(idx)}
                        >
                          Delete
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={closeModal}>
              Cancel
            </Button>
            <Button onClick={handleSave}>
              {editingEvent?._id ? "Save" : "Add"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Event</DialogTitle>
          </DialogHeader>
          <p>Are you sure you want to delete this event?</p>
          <DialogFooter>
            <Button variant="outline" onClick={closeDeleteModal}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDelete}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {ticketModalOpen && (
        <Dialog open={ticketModalOpen} onOpenChange={setTicketModalOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {editingTicketIndex !== null ? "Edit Ticket" : "Add Ticket"}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-2">
              <div>
                <label className="block mb-1 font-medium">Ticket Name</label>
                <Input
                  name="name"
                  placeholder="Ticket Name"
                  value={editingTicket?.name || ""}
                  onChange={handleTicketChange}
                />
              </div>
              <div>
                <label className="block mb-1 font-medium">Price</label>
                <Input
                  name="price"
                  type="number"
                  placeholder="Price"
                  value={editingTicket?.price || 0}
                  onChange={handleTicketChange}
                />
              </div>
              <div>
                <label className="block mb-1 font-medium">Total Quantity</label>
                <Input
                  name="total"
                  type="number"
                  placeholder="Total Quantity"
                  value={editingTicket?.quantity?.total || 0}
                  onChange={handleTicketChange}
                />
              </div>
              {ticketError && (
                <div className="text-red-500 text-sm">{ticketError}</div>
              )}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={closeTicketModal}>
                Cancel
              </Button>
              <Button onClick={handleSaveTicket}>
                {editingTicketIndex !== null ? "Save" : "Add"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
