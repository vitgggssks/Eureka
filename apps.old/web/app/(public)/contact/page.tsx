import { ContactForm } from "@/components/contact-form";

export const metadata = { title: "Contact" };

export default async function ContactPage({ searchParams }: { searchParams: { subject?: string } }) {
  return (
    <div className="shell py-10 max-w-3xl">
      <h1 className="h-section">Contact us</h1>
      <p className="sub-section mb-6">Questions about plans, data sources, partnerships or white label portals — send us a message. Messages are stored and visible to administrators.</p>
      <ContactForm defaultSubject={searchParams.subject || ""} />
    </div>
  );
}
