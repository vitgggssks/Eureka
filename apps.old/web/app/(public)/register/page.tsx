import { RegisterForm } from "@/components/auth-forms";

export const metadata = { title: "Create account" };

export default function RegisterPage({ searchParams }: { searchParams: { plan?: string } }) {
  return <RegisterForm plan={searchParams.plan || ""} />;
}
