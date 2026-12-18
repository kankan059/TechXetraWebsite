"use client";

import type { FormEvent } from "react";
import { footerInfo } from "@/data/info/footer";

const topics = ["General enquiry", "Sponsorship", "Technical support", "Registration", "Other"];
const field = "mt-2 w-full rounded-lg border border-[#474050] bg-[#131119] px-4 py-3 text-white placeholder:text-white/40 focus:outline-2 focus:outline-offset-2 focus:outline-[#c9b4ff]";

export default function ContactPage() {
  function openDraft(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const subject = encodeURIComponent(`TechXetra · ${values.get("subject")}`);
    const body = encodeURIComponent(`${values.get("message")}\n\n${values.get("name")}\n${values.get("email")}`);
    window.location.href = `mailto:${footerInfo.supportEmail}?subject=${subject}&body=${body}`;
  }

  return (
    <main className="min-h-screen bg-[radial-gradient(ellipse_at_12%_8%,#34264a_0%,#15111e_40%,#0c0c11_78%)] px-5 pb-24 pt-32 font-roboto text-white sm:px-10 lg:pt-40">
      <div className="mx-auto grid max-w-6xl items-start gap-12 lg:grid-cols-[1fr_1.05fr] lg:gap-20">
        <section aria-labelledby="contact-title">
          <p className="text-sm tracking-widest text-[#d4bedf]">TechXetra · Tezpur University</p>
          <h1 id="contact-title" className="my-7 text-[clamp(3.6rem,8vw,7rem)] font-bold leading-[.94] tracking-[-.065em]">Contact<br />the team<span className="text-[#baa0eb]">.</span></h1>
          <address className="mt-10 space-y-5 border-t border-white/20 pt-6 text-base not-italic text-[#e8e0ee]">
            <a className="block w-fit underline decoration-white/30 underline-offset-4 hover:text-white" href={`mailto:${footerInfo.supportEmail}`}>{footerInfo.supportEmail}</a>
            <a className="block w-fit hover:underline" href={`tel:${footerInfo.contactPhone}`}>{footerInfo.contactPhoneDisplay}</a>
            <p className="text-white/65">{footerInfo.university}<br />{footerInfo.address.join(", ")}</p>
          </address>
        </section>
        <form id="contact-form" onSubmit={openDraft} className="scroll-mt-28 space-y-5 rounded-[1.5rem] border border-[#514659] bg-[linear-gradient(145deg,#302835,#1b1821_48%,#17151c)] p-5 shadow-[inset_0_1px_0_#ffffff18,0_24px_60px_-28px_#000] sm:p-9">
          <h2 className="text-3xl font-medium tracking-tight">Write to us</h2>
          <label className="block text-sm">Topic
            <select name="subject" className={field}>{topics.map(topic => <option key={topic}>{topic}</option>)}</select>
          </label>
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="block min-w-0 text-sm">Your name<input name="name" autoComplete="name" required className={field} /></label>
            <label className="block min-w-0 text-sm">Email address<input name="email" type="email" autoComplete="email" required className={field} /></label>
          </div>
          <label className="block text-sm">Message<textarea name="message" required rows={5} className={field + " resize-y"} /></label>
          <button className="rounded-full bg-[#d8c4fc] px-6 py-3 font-semibold text-[#24182e] hover:bg-white" type="submit">Open email draft</button>
          <p className="text-sm text-white/65">Review and send your message in your email app.</p>
        </form>
      </div>
    </main>
  );
}
