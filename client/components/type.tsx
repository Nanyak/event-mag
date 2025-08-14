export type PostType = {
  eventDate: string;
  views: number;
  author: {
    _id: string;
    name: string;
    username: string;
    image?: string;
  };
  _id: string;
  description: string;
  image: string;
  category: { _id: string; name: string };
  title: string;
  status: string;
};
export type UserType = {
  name?: string;
  username?: string; // required, not optional/undefined
  image?: string;
  bio?: string;
  _id?: string;
};
export interface PurchaseType {
  _id: string;
  userId: string;
  eventId: {
    _id: string;
    title: string;
    eventDate: string;
    location: string;
  };
  tickets: Array<{
    ticketId: {
      name: string;
      price: number;
    };
    quantity: number;
    price: number;
  }>;
  totalPrice: number;
  status: string;
  qrToken: string;
  createdAt: string;
  checked: boolean;
}

export type EventType = {
  _id?: string | number;
  title: string;
  date: string;
  location: string;
  status?: string;
  image: string;
};
