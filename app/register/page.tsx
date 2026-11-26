import type { Metadata } from "next";
import { AuthForm } from "@/components/AuthForm";

export const metadata: Metadata = {
  title: "Create account",
  description: "Start your Waypoint training logbook.",
};

export default function RegisterPage() {
  return <AuthForm mode="register" />;
}
