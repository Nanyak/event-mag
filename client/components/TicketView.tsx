// TicketView.tsx
import React, { useEffect, useState } from "react";
import { formatDate } from "@/lib/utils";

interface EventType {
  title: string;
  date: string;
  location: string;
  eventDate: string;
}

interface TicketType {
  status: string;
  eventId: {
    title: string;
    eventDate: string;
    location: string;
  };
  tickets: Array<{
    ticketId: { name: string; price: number };
    quantity: number;
    price: number;
  }>;
  totalPrice: number;
  qrToken: string;
  createdAt: string;
}

interface TicketViewProps {
  event: EventType;
  ticket: TicketType;
  cancelPurchase: () => Promise<void>;
}
import Image from "next/image";
import {
  Card,
  CardHeader,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Calendar,
  MapPin,
  QrCode,
  Ticket,
  TicketCheck,
  Users,
  X,
} from "lucide-react";
// You may need to install lucide-react: npm install lucide-react

// const TicketDetails = ({ ticket }: { ticket: Ticket }) => (
//   <div className="border rounded p-2 text-xs text-muted-foreground">
//     {/* Render ticket details here */}
//     Status: {ticket.status.charAt(0).toUpperCase() + ticket.status.slice(1)}
//   </div>
// );

const TicketView: React.FC<TicketViewProps> = ({
  event,
  ticket,
  cancelPurchase,
}) => {
  const [qrCode, setQrCode] = useState<string | null>(null);
  useEffect(() => {
    console.log("Ticket in TicketView:", ticket);
    if (!ticket.qrToken) {
      console.error("No qrToken found in ticket:", ticket);
      return;
    }
    const fetchQRCode = async () => {
      try {
        const response = await fetch(`http://localhost:3001/qrcode/`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ qrToken: ticket.qrToken }),
          credentials: "include",
        });
        if (!response.ok) {
          throw new Error("Failed to fetch QR code");
        }
        const data = await response.json();
        setQrCode(data.qrCode);
      } catch (error) {
        console.error("Error fetching QR code:", error);
      }
    };
    fetchQRCode();
  }, [ticket.qrToken]);

  const totalTickets = ticket.tickets.reduce((sum, t) => sum + t.quantity, 0);

  // Add canCancel logic
  const canCancel = (() => {
    if (ticket.status !== "upcoming") return false;
    const eventDate = new Date(ticket.eventId.eventDate);
    const now = new Date();
    const oneHourMs = 1 * 60 * 60 * 1000;
    const twelveHoursMs = 12 * 60 * 60 * 1000;
    const purchaseDate = new Date(ticket.createdAt);
    return (
      eventDate.getTime() - now.getTime() > oneHourMs &&
      now.getTime() - purchaseDate.getTime() <= twelveHoursMs
    );
  })();

  return (
    <Card className="max-w-md mx-auto overflow-hidden shadow-lg">
      <CardHeader className="bg-gradient-to-r from-purple-500 to-indigo-600 text-white p-4">
        <div className="flex justify-between items-center">
          <h2 className="text-xl font-bold">{event.title}</h2>
          <Badge
            variant={ticket.status === "upcoming" ? "default" : "destructive"}
            className="text-xs"
          >
            {ticket.status.charAt(0).toUpperCase() + ticket.status.slice(1)}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="p-6 space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="flex items-center space-x-2">
            <Calendar className="text-muted-foreground" size={20} />
            <span>{formatDate(ticket.eventId.eventDate)}</span>
          </div>

          <div className="flex items-center space-x-2">
            <MapPin className="text-muted-foreground" size={20} />
            <span className="truncate">{ticket.eventId.location}</span>
          </div>
        </div>

        <div className="flex items-center space-x-2 text-sm text-muted-foreground">
          <Calendar className="h-4 w-4" />
          <span>Purchased on {formatDate(ticket.createdAt)}</span>
        </div>

        <div className="flex flex-wrap gap-4 mt-4">
          {ticket.tickets.map((t, index) => (
            <div key={index} className="flex items-center">
              <Ticket className="h-4 w-4 text-muted-foreground mr-1" />
              <span className="text-sm font-medium">
                {t.ticketId.name} ({t.quantity})
              </span>
            </div>
          ))}

          <div className="flex items-center">
            <Users className="h-4 w-4 text-muted-foreground mr-1" />
            <span className="text-sm font-medium">
              {totalTickets} {totalTickets === 1 ? "ticket" : "tickets"}
            </span>
          </div>

          <div className="flex items-center">
            <span className="text-sm font-bold text-primary">
              {ticket.totalPrice.toLocaleString()} ₫
            </span>
          </div>
        </div>

        <div className="text-center">
          <Image
            src={qrCode || ""}
            alt="QR Code"
            className="mx-auto mb-2 text-muted-foreground"
            width={100}
            height={100}
          />
          <p className="text-xs text-muted-foreground">
            Scan QR code at the entrance
          </p>
        </div>
      </CardContent>

      <CardFooter className="flex justify-between p-4 border-t">
        <Button
          variant="outline"
          size="sm"
          color="destructive"
          onClick={cancelPurchase}
          disabled={!canCancel}
        >
          <X className="mr-2" size={16} />
          Cancel Ticket
        </Button>
        <Button size="sm">
          <TicketCheck className="mr-2" size={16} />
          Download
        </Button>
      </CardFooter>
    </Card>
  );
};

export default TicketView;
