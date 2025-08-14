"use client";

import { useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { getUserData } from "@/app/utils/cookies";
import { Input } from "@/components/ui/input";
import { Textarea } from "./ui/textarea";
import { Button } from "./ui/button";
import { useEventCreateContext } from "@/app/(root)/events/create/layout";

interface CreateEventTicketsProps {
  className?: string;
}

export default function CreateEventTickets({ className }: CreateEventTicketsProps) {
  const router = useRouter();
  const user = getUserData();

  const { data, setData } = useEventCreateContext();
  const [error, setError] = useState("");
  useEffect(() => {
    if (
      !data.info.title ||
      !data.info.description ||
      !data.info.image ||
      !data.info.category
    ) {
      router.push("/events/create?step=info");
    }
  }, [data.info, router]);
  // Modal state
  const [showModal, setShowModal] = useState(false);
  const [editingTicketIndex, setEditingTicketIndex] = useState<number | null>(null);
  const [draftTicket, setDraftTicket] = useState<any>(null);

  // Open modal for new ticket
  const handleAddTicket = () => {
    setDraftTicket({
      name: "",
      price: 0,
      description: "",
      quantity: 1,
      saleStart: "",
      saleEnd: "",
      image: null,
    });
    setEditingTicketIndex(null);
    setShowModal(true);
  };

  // Open modal for editing
  const handleEditTicket = (idx: number) => {
    setDraftTicket({ ...data.tickets[idx] });
    setEditingTicketIndex(idx);
    setShowModal(true);
  };

  // Save ticket (add or update)
  const handleSaveTicket = () => {
    if (!draftTicket.name || draftTicket.price === undefined) {
      setError("Tên vé và giá vé là bắt buộc");
      return;
    }
    setData(prev => {
      let tickets = [...prev.tickets];
      if (editingTicketIndex !== null) {
        tickets[editingTicketIndex] = draftTicket;
      } else {
        tickets.push(draftTicket);
      }
      return { ...prev, tickets };
    });
    setShowModal(false);
    setEditingTicketIndex(null);
    setDraftTicket(null);
    setError("");
  };

  // Remove ticket
  const handleRemoveTicket = (idx: number) => {
    setData(prev => ({
      ...prev,
      tickets: prev.tickets.filter((_, i) => i !== idx)
    }));
  };

  // Handle draft ticket change
  const handleDraftChange = (field: string, value: any) => {
    setDraftTicket((prev: any) => ({ ...prev, [field]: value }));
  };



  const { mutate: createEventandTickets, isPending } = useMutation({
    mutationFn: async () => {
      //create event
      const eventRes = await fetch("http://localhost:3001/events", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          ...data.info,
          userId: user?._id,
          author: {
            _id: user?._id,
            name: user?.name,
            username: user?.username,
            image: user?.image,
          },
        }),
      });

      if (!eventRes.ok) {
        const error = await eventRes.json();
        throw new Error(error.message || "Failed to create event");
      }

      const createdEvent = await eventRes.json();
      //create ticket 1 by 1
      for (const ticket of data.tickets) {
        const ticketRes = await fetch("http://localhost:3001/tickets", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            name: ticket.name,
            price: ticket.price,
            description: ticket.description,
            quantity: {
              total: ticket.quantity,
              available: ticket.quantity,
              sold: 0
            },
            eventId: createdEvent._id,
            userId: user?._id,
          }),
        });
        if (!ticketRes.ok) {
          const error = await ticketRes.json();
          throw new Error(error.message || "Failed to create ticket");
        }
      }
      return createdEvent;
    },
    onSuccess: () => {
      router.push("/");
      router.refresh();
    },
    onError: (error: Error) => {
      setError(error.message);
    },
  });
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    createEventandTickets();
  };
  return (
    <div className={className}>
      <h2 className="text-center text-xl font-bold mb-6">Loại vé</h2>
      <div className="flex justify-center mb-6">
        <Button type="button" onClick={handleAddTicket} className="flex items-center gap-2 bg-green-500 text-white px-4 py-2 rounded">
          + Tạo loại vé mới
        </Button>
      </div>
      {/* Ticket summary list */}
      {data.tickets.length === 0 && (
        <p className="text-center text-gray-400">Chưa có loại vé nào</p>
      )}
      {data.tickets.length > 0 && (
        <div className="mb-8">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b">
                <th className="py-2">Tên vé</th>
                <th className="py-2">Giá vé</th>
                <th className="py-2">Hành động</th>
              </tr>
            </thead>
            <tbody>
              {data.tickets.map((ticket, idx) => (
                <tr key={idx} className="border-b">
                  <td className="py-2">{ticket.name}</td>
                  <td className="py-2">{ticket.price?.toLocaleString() || 0}đ</td>
                  <td className="py-2">
                    <Button type="button" size="sm" onClick={() => handleEditTicket(idx)} className="mr-2">Sửa</Button>
                    <Button type="button" size="sm" variant="destructive" onClick={() => handleRemoveTicket(idx)}>Xóa</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {/* Modal for ticket form */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-40 z-50 flex items-center justify-center">
          <div className="bg-white rounded-lg shadow-lg p-8 w-full max-w-xl relative">
            <button
              type="button"
              onClick={() => setShowModal(false)}
              className="absolute top-2 right-2 text-gray-400 hover:text-gray-700 text-2xl"
              aria-label="Đóng"
            >
              ×
            </button>
            <h3 className="text-lg font-bold mb-4">{editingTicketIndex !== null ? "Sửa loại vé" : "Tạo loại vé mới"}</h3>
            <div className="mb-4">
              <label className="block font-semibold mb-2">Ticket name</label>
              <Input
                type="name"
                value={draftTicket?.name || ""}
                onChange={e => handleDraftChange("name", e.target.value)}
                maxLength={50}
                required
                placeholder="Ticket name"
              />
            </div>
            <div className="mb-4">
              <label className="block font-semibold mb-2">Price</label>
              <Input
                type="number"
                value={draftTicket?.price || 0}
                onChange={e => handleDraftChange("price", Number(e.target.value))}
                min={0}
                required
              />
            </div>
            <div className="mb-4">
              <label className="block font-semibold mb-2">Ticket quantity</label>
              <Input
                type="number"
                value={draftTicket?.quantity || 0}
                onChange={e => handleDraftChange("quantity", Number(e.target.value))}
                min={0}
                required
              />
            </div>
            <div className="mb-4">
              <label className="block font-semibold mb-2">Ticket description</label>
              <Input
                type="text"
                value={draftTicket?.description || ""}
                onChange={e => handleDraftChange("description", e.target.value)}
              />
            </div>
            {/* You can add more fields as needed */}
            <div className="flex justify-end gap-4 mt-6">
              <Button type="button" variant="ghost" onClick={() => setShowModal(false)}>
                Cancel
              </Button>
              <Button type="button" onClick={handleSaveTicket}>
                Save
              </Button>
            </div>
            {error && <p className="text-red-500 text-14-regular mt-2 text-center">{error}</p>}
          </div>
        </div>
      )}
            <Button type="button" onClick={() => router.push("/events/create?step=info")} className="startup-form_btn !mt-8">
        Back
      </Button>
      <Button type="button" onClick={handleSubmit} className="startup-form_btn !mt-8">
        Submit
      </Button>
    </div>
    
  );
}

