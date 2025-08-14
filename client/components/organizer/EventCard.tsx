import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Calendar,
  MapPin,
  Edit,
  Users,
  FileText,
  LayoutGrid,
} from "lucide-react";
import Image from "next/image";

interface EventCardProps {
  id: string | number;
  title: string;
  date: string;
  location: string;
  image: string;
  status?: string;
}

export default function EventCard({
  id,
  title,
  date,
  location,
  image,
  status,
}: EventCardProps) {
  return (
    <Card className="flex flex-col md:flex-row items-center p-4 mb-4 bg-white shadow-lg rounded-lg">
      <div className="w-32 h-24 bg-gray-200 rounded mr-4 relative overflow-hidden">
        <Image
          src={image}
          alt={title}
          fill
          className="object-cover"
          sizes="128px"
        />
      </div>
      <div className="flex-1">
        <div className="flex items-center gap-2">
          <h2 className="font-semibold text-lg">{title}</h2>
          {status && (
            <span className="ml-2 px-2 py-1 text-xs rounded bg-yellow-100 text-yellow-800">
              {status}
            </span>
          )}
        </div>
        <div className="flex items-center text-sm text-gray-500 mt-1 gap-4">
          <span className="flex items-center gap-1">
            <Calendar className="w-4 h-4" /> {date}
          </span>
          <span className="flex items-center gap-1">
            <MapPin className="w-4 h-4" /> {location}
          </span>
        </div>
        <div className="flex gap-2 mt-3">
          <Link href={`/organizer/events/${id}/summary`}>
            <Button size="sm" variant="outline">
              <FileText className="w-4 h-4 mr-1" /> Summary
            </Button>
          </Link>
          <Link href={`/organizer/events/${id}/members`}>
            <Button size="sm" variant="outline">
              <Users className="w-4 h-4 mr-1" /> Members
            </Button>
          </Link>
          <Link href={`/organizer/events/${id}/orders`}>
            <Button size="sm" variant="outline">
              <LayoutGrid className="w-4 h-4 mr-1" /> Orders
            </Button>
          </Link>
          <Link href={`/organizer/events/${id}/seats`}>
            <Button size="sm" variant="outline">
              <LayoutGrid className="w-4 h-4 mr-1" /> Seating Chart
            </Button>
          </Link>
          <Link href={`/organizer/events/${id}/edit`}>
            <Button size="sm" variant="outline">
              <Edit className="w-4 h-4 mr-1" /> Edit
            </Button>
          </Link>
        </div>
      </div>
    </Card>
  );
}
