"use client";

import { FormEvent, useEffect, useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

import SectionTitle from "@/components/ui/SectionTitle";

gsap.registerPlugin(ScrollTrigger);

const contactDetails = [
  {
    title: "General Enquiries",
    description: "Questions about TechXetra, registration or the event.",
    email: "general",
    topic: "general",
  },
  {
    title: "Sponsorship",
    description: "Interested in partnering with our technology festival?",
    email: "sponsorship",
    topic: "sponsorship",
  },
  {
    title: "Technical Support",
    description: "Need help with the website or registration process?",
    email: "support",
    topic: "technical",
  },
];

const STAR = "M12 0l2.4 9.6L24 12l-9.6 2.4L12 24l-2.4-9.6L0 12l9.6-2.4z";

const FIELD =
  "w-full rounded-xl border border-white/15 bg-[#060b18] px-4 py-3.5 font-pixel text-[15px] text-white outline-none transition-[border-color,box-shadow] duration-200 placeholder:text-white/40 focus:border-[#55DFFF] focus:shadow-[0_0_0_3px_rgba(85,223,255,0.18)]";

const LABEL =
  "mb-2.5 block font-roboto text-[13px] tracking-[0.12em] text-white";

/* ------------------------------------------------------------------ */
/* Constellation: drifting stars, lines between neighbours, and lines  */
/* that reach toward the cursor. Capped resolution, pauses when the    */
/* tab is hidden, a single still frame for reduced motion.             */
/* ------------------------------------------------------------------ */
function Constellation() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const holder = canvas?.parentElement;
    if (!canvas || !holder) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let w = 0;
    let h = 0;
    let dpr = 1;
    let raf = 0;
    let last = 0;
    const pointer = { x: -9999, y: -9999 };

    type Node = { x: number; y: number; vx: number; vy: number; r: number; a: number };
    let nodes: Node[] = [];

    const build = () => {
      w = holder.clientWidth;
      h = holder.clientHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const count = w < 768 ? 38 : 70;
      nodes = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.16,
        vy: (Math.random() - 0.5) * 0.16,
        r: 0.6 + Math.random() * 1.3,
        a: 0.4 + Math.random() * 0.6,
      }));
    };

    const LINK = () => (w < 768 ? 95 : 130);
    const REACH = () => (w < 768 ? 120 : 170);

    const draw = (step: number) => {
      ctx.clearRect(0, 0, w, h);
      const link = LINK();
      const reach = REACH();

      for (const n of nodes) {
        n.x += n.vx * step;
        n.y += n.vy * step;
        if (n.x < -10) n.x = w + 10;
        else if (n.x > w + 10) n.x = -10;
        if (n.y < -10) n.y = h + 10;
        else if (n.y > h + 10) n.y = -10;
      }

      ctx.lineWidth = 0.7;
      for (let i = 0; i < nodes.length; i += 1) {
        const a = nodes[i];
        for (let j = i + 1; j < nodes.length; j += 1) {
          const b = nodes[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const d = dx * dx + dy * dy;
          if (d < link * link) {
            const o = (1 - Math.sqrt(d) / link) * 0.32;
            ctx.strokeStyle = `rgba(143,216,255,${o.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }

        const px = a.x - pointer.x;
        const py = a.y - pointer.y;
        const pd = px * px + py * py;
        if (pd < reach * reach) {
          const o = (1 - Math.sqrt(pd) / reach) * 0.6;
          ctx.strokeStyle = `rgba(85,223,255,${o.toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(pointer.x, pointer.y);
          ctx.stroke();
        }
      }

      for (const n of nodes) {
        ctx.fillStyle = `rgba(234,244,255,${n.a.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const loop = (t: number) => {
      raf = requestAnimationFrame(loop);
      const dt = last ? Math.min(t - last, 50) : 16;
      last = t;
      draw(dt / 16);
    };

    const start = () => {
      if (reduced || raf || document.hidden) return;
      last = 0;
      raf = requestAnimationFrame(loop);
    };

    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };

    const onVisibility = () => (document.hidden ? stop() : start());

    const onMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
    };

    const onLeave = () => {
      pointer.x = -9999;
      pointer.y = -9999;
    };

    build();
    if (reduced) draw(0);
    else start();

    const ro = new ResizeObserver(() => {
      build();
      if (reduced) draw(0);
    });
    ro.observe(holder);

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerleave", onLeave, { passive: true });

    return () => {
      stop();
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
      <div className="sticky top-0 h-svh w-full">
        <canvas ref={canvasRef} className="block h-full w-full" />
      </div>
    </div>
  );
}

export default function ContactPage() {
  const sectionRef = useRef<HTMLElement>(null);
  const teamsRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLDivElement>(null);
  const [submitted, setSubmitted] = useState(false);
  const [subject, setSubject] = useState("");
  const [active, setActive] = useState<"teams" | "form">("teams");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    // Connect the form to your API or email service before enabling submissions.
    setSubmitted(true);
  }

  function go(target: "teams" | "form", block: ScrollLogicalPosition = "start") {
    const el = target === "teams" ? teamsRef.current : formRef.current;
    el?.scrollIntoView({ behavior: "smooth", block });
  }

  function chooseTopic(topic: string) {
    setSubmitted(false);
    setSubject(topic);
    requestAnimationFrame(() => go("form", "center"));
  }

  // Keep the floating switcher in step with where the reader is.
  useEffect(() => {
    const teams = teamsRef.current;
    const form = formRef.current;
    if (!teams || !form) return;

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActive(entry.target === form ? "form" : "teams");
          }
        }
      },
      { rootMargin: "-35% 0px -45% 0px" }
    );

    io.observe(teams);
    io.observe(form);
    return () => io.disconnect();
  }, []);

  useLayoutEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const ctx = gsap.context(() => {
      const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;

      if (reducedMotion) return;

      gsap.fromTo(
        ".contact-intro",
        { autoAlpha: 0, y: 28 },
        {
          autoAlpha: 1,
          y: 0,
          duration: 0.9,
          ease: "power3.out",
          scrollTrigger: {
            trigger: ".contact-intro",
            start: "top 85%",
            once: true,
          },
        }
      );

      gsap.fromTo(
        ".contact-card",
        { autoAlpha: 0, y: 30 },
        {
          autoAlpha: 1,
          y: 0,
          duration: 0.7,
          stagger: 0.15,
          ease: "power3.out",
          scrollTrigger: {
            trigger: ".contact-cards",
            start: "top 85%",
            once: true,
          },
        }
      );

      gsap.fromTo(
        ".contact-form-panel",
        { autoAlpha: 0, x: 35 },
        {
          autoAlpha: 1,
          x: 0,
          duration: 0.9,
          ease: "power3.out",
          scrollTrigger: {
            trigger: ".contact-form-panel",
            start: "top 85%",
            once: true,
          },
        }
      );
    }, section);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      className="relative isolate overflow-x-clip bg-[radial-gradient(ellipse_at_50%_0%,#0a1430_0%,#04060f_54%,#000_100%)] px-4 pb-36 pt-20 text-white sm:px-8 sm:pt-28 lg:px-12 lg:pt-32"
    >
      <Constellation />

      {/* Dark top and bottom fade */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(0,0,0,0.55)_0%,transparent_16%,transparent_80%,rgba(0,0,0,0.7)_100%)]"
      />

      {/* Floating switcher */}
      <div className="fixed bottom-6 left-1/2 z-40 -translate-x-1/2">
        <div
          role="tablist"
          aria-label="Contact sections"
          className="flex items-center gap-1 rounded-full border border-white/20 bg-[#0d131f]/85 p-1.5 shadow-2xl backdrop-blur-xl"
        >
          <button
            type="button"
            role="tab"
            aria-selected={active === "teams"}
            onClick={() => go("teams")}
            className={`rounded-full px-4 py-2 text-xs font-semibold transition sm:px-5 ${
              active === "teams"
                ? "bg-[#55DFFF] text-black shadow-lg"
                : "text-white/75 hover:text-white"
            }`}
          >
            Reach a team
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={active === "form"}
            onClick={() => go("form", "center")}
            className={`rounded-full px-4 py-2 text-xs font-semibold transition sm:px-5 ${
              active === "form"
                ? "bg-[#55DFFF] text-black shadow-lg"
                : "text-white/75 hover:text-white"
            }`}
          >
            Send a message
          </button>
        </div>
      </div>

      <div className="relative mx-auto max-w-7xl">
        {/* Intro */}
        <header className="contact-intro mb-16 sm:mb-20 lg:mb-24">
          <SectionTitle title="Contact Us" />

          <div className="mt-10 max-w-4xl">
            <p className="flex items-center gap-3 font-roboto text-sm uppercase tracking-[0.22em] text-[#55DFFF] sm:text-base">
              <span aria-hidden="true" className="h-px w-10 bg-[#55DFFF]" />
              Have an idea? Let&apos;s talk.
            </p>

            <h1 className="mt-5 font-heading text-4xl leading-[1.05] tracking-tight text-white sm:text-5xl lg:text-7xl">
              LET&apos;S <span className="text-[#55DFFF]">CONNECT.</span>
            </h1>

            <p className="mt-6 max-w-2xl font-pixel text-[15px] leading-7 text-white/85 sm:text-base sm:leading-8">
              Got a question, an exciting idea, or want to be part of
              TechXetra? We&apos;d love to hear from you. Reach out to our
              team and let&apos;s make something extraordinary happen.
            </p>
          </div>
        </header>

        {/* Contact categories */}
        <div
          ref={teamsRef}
          className="contact-cards mb-20 grid scroll-mt-28 gap-4 sm:mb-28 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6"
        >
          {contactDetails.map((item) => (
            <article
              key={item.email}
              className="contact-card group relative flex flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#0a1020]/85 p-6 transition-[border-color,transform] duration-300 hover:-translate-y-1 hover:border-[#55DFFF]/60 sm:p-8"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -right-12 -top-12 size-44 rounded-full bg-[#55DFFF]/15 blur-2xl transition-opacity duration-300 group-hover:bg-[#55DFFF]/25"
              />

              <span className="relative flex size-11 items-center justify-center rounded-xl border border-[#55DFFF]/40 bg-[#55DFFF]/10">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  className="size-4"
                  fill="#55DFFF"
                >
                  <path d={STAR} />
                </svg>
              </span>

              <h2 className="relative mt-7 font-roboto text-xl text-white sm:text-2xl">
                {item.title}
              </h2>

              <p className="relative mt-3 font-pixel text-[15px] leading-7 text-white/80 sm:text-base">
                {item.description}
              </p>

              <button
                type="button"
                onClick={() => chooseTopic(item.topic)}
                className="relative mt-auto flex w-full items-center justify-between gap-3 border-t border-white/15 pt-5 text-left font-roboto text-sm tracking-wider text-[#55DFFF] transition-colors group-hover:border-[#55DFFF]/50 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#55DFFF]"
                style={{ marginTop: "1.75rem" }}
              >
                <span>WRITE TO THIS TEAM</span>
                <span
                  aria-hidden="true"
                  className="text-lg transition-transform duration-300 group-hover:translate-x-1"
                >
                  →
                </span>
              </button>
            </article>
          ))}
        </div>

        {/* Form section */}
        <div className="grid items-start gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:gap-20">
          <div className="contact-intro lg:sticky lg:top-28">
            <p className="flex items-center gap-3 font-roboto text-sm uppercase tracking-[0.2em] text-[#55DFFF]">
              <span aria-hidden="true" className="h-px w-10 bg-[#55DFFF] " />
              Your next move starts here
            </p>

            <h2 className="mt-5 font-roboto text-3xl leading-[1.08] text-white sm:text-4xl lg:text-5xl">
              SEND US A
              <br />
              <span className="text-[#55DFFF]">MESSAGE.</span>
            </h2>

            <p className="mt-6 max-w-lg font-pixel text-[15px] leading-7 text-white/85 sm:text-base sm:leading-8">
              Tell us what&apos;s on your mind. Whether it&apos;s a
              collaboration, a question, or a new opportunity, our team is
              ready to listen.
            </p>

            <div className="mt-10 flex items-center gap-3">
              <span className="size-2 rounded-full bg-[#55DFFF] shadow-[0_0_12px_rgba(85,223,255,0.8)]" />

              <span className="font-roboto text-sm tracking-wider text-white/80">
                TECHXETRA · TEZPUR UNIVERSITY
              </span>
            </div>
          </div>

          <div
            ref={formRef}
            id="contact-form"
            className="contact-form-panel scroll-mt-28 overflow-hidden rounded-2xl border border-white/15 bg-[#080d1c]/90 p-5 shadow-[0_30px_80px_-30px_rgba(0,0,0,0.9)] sm:p-8 lg:p-10"
          >
            <div
              aria-hidden="true"
              className="-mx-5 -mt-5 mb-6 h-[2px] bg-gradient-to-r from-transparent via-[#55DFFF] to-transparent sm:-mx-8 sm:-mt-8 sm:mb-8 lg:-mx-10 lg:-mt-10 lg:mb-10"
            />

            {submitted ? (
              <div
                role="status"
                className="flex min-h-80 flex-col justify-center"
              >
                <p className="font-roboto text-sm uppercase tracking-widest text-[#55DFFF]">
                  Form interaction complete
                </p>

                <h3 className="mt-5 font-heading text-2xl text-white sm:text-3xl">
                  One more step.
                </h3>

                <p className="mt-4 font-pixel text-[15px] leading-7 text-white/85 sm:text-base">
                  The form still needs an API or email service to deliver
                  your message. No message has been sent yet.
                </p>

                <button
                  type="button"
                  onClick={() => setSubmitted(false)}
                  className="mt-8 w-fit font-roboto text-sm text-[#55DFFF] transition-opacity hover:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#55DFFF]"
                >
                  BACK TO FORM
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid gap-6 sm:grid-cols-2">
                  <div>
                    <label htmlFor="contact-name" className={LABEL}>
                      YOUR NAME
                    </label>

                    <input
                      id="contact-name"
                      name="name"
                      type="text"
                      autoComplete="name"
                      placeholder="Enter your name"
                      required
                      className={FIELD}
                    />
                  </div>

                  <div>
                    <label htmlFor="contact-email" className={LABEL}>
                      EMAIL ADDRESS
                    </label>

                    <input
                      id="contact-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      placeholder="you@example.com"
                      required
                      className={FIELD}
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="contact-subject" className={LABEL}>
                    WHAT&apos;S THIS ABOUT?
                  </label>

                  <select
                    id="contact-subject"
                    name="subject"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    required
                    className={FIELD}
                  >
                    <option value="" disabled>
                      Select a topic
                    </option>
                    <option value="general">General Enquiry</option>
                    <option value="sponsorship">Sponsorship</option>
                    <option value="registration">Registration</option>
                    <option value="technical">Technical Support</option>
                    <option value="other">Other</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="contact-message" className={LABEL}>
                    YOUR MESSAGE
                  </label>

                  <textarea
                    id="contact-message"
                    name="message"
                    rows={5}
                    placeholder="Tell us a little about your enquiry..."
                    required
                    className={`${FIELD} resize-y leading-7`}
                  />
                </div>

                <button
                  type="submit"
                  className="group flex w-full items-center justify-between rounded-xl bg-[#55DFFF] px-5 py-4 font-roboto text-sm tracking-wider text-black transition-colors duration-300 hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#55DFFF] sm:px-6"
                >
                  <span>SEND MESSAGE</span>

                  <span
                    aria-hidden="true"
                    className="text-xl transition-transform duration-300 group-hover:translate-x-1"
                  >
                    →
                  </span>
                </button>

                <p className="font-pixel text-xs leading-6 text-white/65 sm:text-sm">
                  Your message will be ready for submission once the contact
                  API or email service is connected.
                </p>
              </form>
            )}
          </div>
        </div>

        {/* Footer CTA */}
        <div className="mt-24 border-t border-white/15 pt-8 sm:mt-32 sm:pt-10">
          <p className="font-pixel text-[15px] leading-7 text-white/75 sm:text-base">
            Three days. New ideas. One shared future.
          </p>

          <p className="mt-3 font-heading text-xl text-[#55DFFF] sm:text-2xl">
            See you at TechXetra.
          </p>
        </div>
      </div>
    </section>
  );
}