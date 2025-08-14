"use client";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useState, useEffect } from "react";
import { getUserData } from "@/app/utils/cookies";

// Fetch tickets for the event
async function fetchTickets(eventId: string) {
  const res = await fetch(`http://localhost:3001/tickets/${eventId}`, {
    credentials: "include",
  });
  if (!res.ok) throw new Error("Failed to fetch tickets");
  return res.json();
}

// Create a new ticket
async function createTicket(ticket: {
  eventId: string;
  name: string;
  price: number;
  quantity: { total: number; sold: number; available: number };
  userId: string;
}) {
  const res = await fetch("http://localhost:3001/tickets/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(ticket),
  });
  if (!res.ok) throw new Error("Failed to create ticket");
  return res.json();
}

export default function EventEditPage() {
  const params = useParams();
  const eventId = String(params.id);

  const { data, isLoading, error } = useQuery({
    queryKey: ["event-edit", eventId],
    queryFn: async () => {
      const res = await fetch(`http://localhost:3001/events/${eventId}`, {
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to fetch event data");
      return res.json();
    },
    enabled: !!eventId,
  });

  // Fetch tickets
  const {
    data: ticketsData,
    isLoading: ticketsLoading,
    error: ticketsError,
    refetch: refetchTickets,
  } = useQuery({
    queryKey: ["tickets", eventId],
    queryFn: () => fetchTickets(eventId),
    enabled: !!eventId,
  });

  const [title, setTitle] = useState("");
  const [location, setLocation] = useState("");
  const [date, setDate] = useState("");
  const [description, setDescription] = useState("");
  const [tickets, setTickets] = useState<
    { name: string; price: number; quantity: number }[]
  >([]);
  const [newTicketName, setNewTicketName] = useState("");
  const [newTicketPrice, setNewTicketPrice] = useState("");
  const [newTicketQuantity, setNewTicketQuantity] = useState("");
  const [editingTicketIndex, setEditingTicketIndex] = useState<number | null>(
    null
  );

  // Populate form when event data loads
  useEffect(() => {
    if (data) {
      setTitle(data.title || "");
      setLocation(data.location || "");
      setDate(data.eventDate ? data.eventDate.slice(0, 16) : "");
      setDescription(data.description || "");
    }
  }, [data]);

  // Populate tickets when ticketsData loads
  useEffect(() => {
    if (ticketsData) {
      setTickets(
        ticketsData.map((t: any) => ({
          name: t.name,
          price: t.price,
          quantity: t.quantity?.total ?? 0,
        }))
      );
    }
  }, [ticketsData]);

  const handleAddTicket = async () => {
    if (newTicketName && newTicketPrice && newTicketQuantity) {
      try {
        const user = getUserData();
        await createTicket({
          eventId,
          name: newTicketName,
          price: parseFloat(newTicketPrice),
          quantity: {
            total: parseInt(newTicketQuantity),
            sold: 0,
            available: parseInt(newTicketQuantity),
          },
          userId: user?._id,
        });
        setNewTicketName("");
        setNewTicketPrice("");
        setNewTicketQuantity("");
        refetchTickets(); // Refresh the ticket list
      } catch (err) {
        alert("Could not add ticket: " + (err as Error).message);
      }
    }
  };

  const handleEditTicket = (index: number) => {
    setEditingTicketIndex(index);
    const ticket = tickets[index];
    setNewTicketName(ticket.name);
    setNewTicketPrice(ticket.price.toString());
    setNewTicketQuantity(ticket.quantity.toString());
  };

  const handleSaveEdit = () => {
    if (
      editingTicketIndex !== null &&
      newTicketName &&
      newTicketPrice &&
      newTicketQuantity
    ) {
      const updatedTickets = [...tickets];
      updatedTickets[editingTicketIndex] = {
        name: newTicketName,
        price: parseFloat(newTicketPrice),
        quantity: parseInt(newTicketQuantity),
      };
      setTickets(updatedTickets);
      setEditingTicketIndex(null);
      setNewTicketName("");
      setNewTicketPrice("");
      setNewTicketQuantity("");
    }
  };

  if (isLoading) return <div>Loading...</div>;
  if (error) return <div className="text-red-500">Error: {error.message}</div>;

  return (
    <div>
      <h1 className="text-2xl font-bold mb-4">Edit Event</h1>
      <Card className="p-6 mb-4">
        <form>
          <div className="mb-4">
            <label className="block mb-1">Event Name</label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className="mb-4">
            <label className="block mb-1">Location</label>
            <Input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            />
          </div>
          <div className="mb-4">
            <label className="block mb-1">Event Date</label>
            <Input
              type="datetime-local"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>
          <div className="mb-4">
            <label className="block mb-1">Description</label>
            <Input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <div className="mb-4">
            <h2 className="text-lg font-semibold mb-2">Tickets</h2>
            <ul className="mb-2">
              {tickets.map((ticket, index) => (
                <li
                  key={index}
                  className="flex justify-between items-center mb-1"
                >
                  <span>
                    {ticket.name} - {ticket.price} VND - Quantity:{" "}
                    {ticket.quantity}
                  </span>
                  <Button type="button" onClick={() => handleEditTicket(index)}>
                    Edit
                  </Button>
                </li>
              ))}
            </ul>
            {editingTicketIndex !== null ? (
              <div className="flex gap-2">
                <Input
                  placeholder="Ticket Name"
                  value={newTicketName}
                  onChange={(e) => setNewTicketName(e.target.value)}
                />
                <Input
                  placeholder="Ticket Price"
                  type="number"
                  value={newTicketPrice}
                  onChange={(e) => setNewTicketPrice(e.target.value)}
                />
                <Input
                  placeholder="Quantity"
                  type="number"
                  value={newTicketQuantity}
                  onChange={(e) => setNewTicketQuantity(e.target.value)}
                />
                <Button type="button" onClick={handleSaveEdit}>
                  Save
                </Button>
              </div>
            ) : (
              <div className="flex gap-2">
                <Input
                  placeholder="Ticket Name"
                  value={newTicketName}
                  onChange={(e) => setNewTicketName(e.target.value)}
                />
                <Input
                  placeholder="Ticket Price"
                  type="number"
                  value={newTicketPrice}
                  onChange={(e) => setNewTicketPrice(e.target.value)}
                />
                <Input
                  placeholder="Quantity"
                  type="number"
                  value={newTicketQuantity}
                  onChange={(e) => setNewTicketQuantity(e.target.value)}
                />
                <Button type="button" onClick={handleAddTicket}>
                  Add Ticket
                </Button>
              </div>
            )}
          </div>
          <Button type="submit">Save Changes</Button>
        </form>
      </Card>
    </div>
  );
}
