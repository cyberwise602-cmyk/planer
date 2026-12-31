import { getMongoDb } from "./mongodb";

interface Ticket {
  _id: string;
  email: string | null;
  subject: string;
  message: string;
  status: "open" | "in_progress" | "resolved" | "closed";
  senderLabel: string | null;
  accessCodeId: string | null;
  createdAt: string;
  updatedAt: string;
}

export async function supportTickets() {
  return (await getMongoDb()).collection<Ticket>("support_requests");
}
