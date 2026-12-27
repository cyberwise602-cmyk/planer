"use client";

import React from "react";
import { RemindersView } from "@/components/reminders/RemindersView";

export default function NotificationsPage() {
  return <RemindersView initialTab="inbox" />;
}
