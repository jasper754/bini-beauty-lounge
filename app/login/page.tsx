import { Suspense } from "react";
import LoginForm from "@/app/login/login-form";

export default function LoginPage() {
  return (
    <Suspense fallback={<main className="min-h-full bg-[#111110]" />}>
      <LoginForm />
    </Suspense>
  );
}
