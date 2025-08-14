import Link from "next/link";
import { EyeIcon } from "lucide-react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { PostType } from "@/components/type";
import { formatDate } from "@/lib/utils";
import { useRouter } from "next/navigation";
import { MouseEvent } from "react";

function EventLink({
  eventId,
  children,
}: {
  eventId: string;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const handleClick = async (e: MouseEvent) => {
    e.preventDefault();
    try {
      const res = await fetch(
        `http://localhost:3001/queue/events/${eventId}/queue/stats`
      );
      if (res.ok) {
        const data = await res.json();
        if (data.workerStatus === "running") {
          router.push(`/waiting-room?eventId=${eventId}`);
          return;
        }
      }
      router.push(`/event/${eventId}`);
    } catch {
      router.push(`/event/${eventId}`);
    }
  };
  return (
    <a href={`/event/${eventId}`} onClick={handleClick}>
      {children}
    </a>
  );
}

const EventCard = ({ post }: { post: PostType }) => {
  const { eventDate, views, author, title, category, _id, image, description } =
    post;

  return (
    <li className="event-card group">
      <div className="flex-between">
        <p className="event_card_date">{formatDate(eventDate)}</p>
        <div className="flex gap-1.5">
          <EyeIcon className="size-6 text-primary" />
          <span className="text-16-medium">{views}</span>
        </div>
      </div>

      <div className="flex-between mt-5 gap-5">
        <div className="flex-1">
          <Link href={`/user/${author._id}`}>
            <p className="text-16-medium line-clamp-1">
              {author.name || "Unknown Author"}
            </p>
          </Link>
          <EventLink eventId={_id}>
            <h3 className="text-26-semibold line-clamp-1">{title}</h3>
          </EventLink>
        </div>
        <Link href={`/user/${author._id}`}>
          <Image
            src={author.image || "/logo.png"}
            alt={author.name || "author"}
            width={48}
            height={48}
            className="rounded-full"
          />
        </Link>
      </div>

      <EventLink eventId={_id}>
        <p className="event-card_desc h-12">{description}</p>
        <img src={image} alt="event" className="event-card_img" />
      </EventLink>

      <div className="flex-between gap-3 mt-5">
        <Link href={`/category/${category._id}`}>
          <p className="text-16-medium">{category.name}</p>
        </Link>
        <Button className="event-card_btn" asChild>
          <EventLink eventId={_id}>Details</EventLink>
        </Button>
      </div>
    </li>
  );
};

export default EventCard;
