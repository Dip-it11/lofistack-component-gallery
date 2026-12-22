"use client";

import { TestimonialWall, type Testimonial } from "@/components/testimonial-wall";

/** Demo content: fictional customers of a fictional studio. Replace with your real, permissioned reviews. */
const T: Testimonial[] = [
  { id: "t1", author: "Hannah Ortiz", role: "Owner", company: "Juniper Yoga (demo)", rating: 5, source: "Google", date: "2026-12-02", tags: ["Websites", "Speed"], verified: true, highlight: "bookings doubled", quote: "We launched the new site on a Friday and by the end of the month our class bookings doubled. The booking flow finally works on phones, which is where 80% of our students are." },
  { id: "t2", author: "Samuel Reyes", role: "Ops manager", company: "Brightline Roofing (demo)", rating: 5, source: "Email", date: "2026-11-21", tags: ["Automation"], verified: true, highlight: "stopped losing leads", quote: "The speed-to-lead workflow means every quote request gets a text within a minute. We stopped losing leads to whoever called back first." },
  { id: "t3", author: "Mei Lin", role: "Founder", company: "Copper Fox Coffee (demo)", rating: 4, source: "Trustpilot", date: "2026-10-30", tags: ["Branding", "Websites"], quote: "Lovely work on the brand refresh. Menus, signage and the site all feel like one family now. Took a round longer than planned, but the extra round was worth it." },
  { id: "t4", author: "David Okonkwo", role: "Practice manager", company: "Atlas Physio (demo)", rating: 5, source: "Google", date: "2026-10-12", tags: ["Websites", "Support"], verified: true, highlight: "answered within the hour", quote: "Every question I sent was answered within the hour, even the silly ones about how to change opening times. The new pages are clear and patients tell us they found us on Google." },
  { id: "t5", author: "Grace Whitfield", role: "Director", company: "Mosaic Legal (demo)", rating: 5, source: "Clutch", date: "2026-09-18", tags: ["Websites"], quote: "We needed a site that looked serious without looking stiff. They nailed the tone. The case-study pages are now our best source of enquiries, and the accessibility work means our older clients can actually read everything without zooming. We've recommended them to two other firms in our building and both have been just as happy with the process and the results." },
  { id: "t6", author: "Tomás Silva", role: "Head of product", company: "Northwind Logistics (demo)", rating: 4, source: "G2", date: "2026-09-02", tags: ["Product UI"], highlight: "cut support tickets", quote: "The new dashboard tables and filters cut support tickets about “where is my shipment” by about a third. A couple of edge cases needed fixing after launch, handled quickly." },
  { id: "t7", author: "Aisha Rahman", role: "Marketing lead", company: "Greenline Solar (demo)", rating: 5, source: "Google", date: "2026-08-14", tags: ["Automation", "Speed"], verified: true, quote: "From the first call to a live landing page in nine days. The form connects straight to our CRM and the nurture emails go out on their own." },
  { id: "t8", author: "Ben Carter", role: "Co-owner", company: "Ferris Bakery (demo)", rating: 3, source: "Google", date: "2026-07-27", tags: ["Websites"], quote: "Good result in the end and the online ordering works well. Communication in the middle of the project was slower than I'd like — I had to chase twice for updates." },
  { id: "t9", author: "Lucía Moreno", role: "Coordinator", company: "Little Lantern Daycare (demo)", rating: 5, source: "Email", date: "2026-07-03", tags: ["Support", "Websites"], highlight: "parents can find everything", quote: "Parents can find everything now — fees, menus, holiday dates — without calling the office. That alone saves us hours every week." },
  { id: "t10", author: "Owen Fitzgerald", role: "CEO", company: "Bright Path Tutors (demo)", rating: 5, source: "Trustpilot", date: "2026-06-11", tags: ["Product UI", "Speed"], quote: "Our booking app went from clunky to calm. Tutors book sessions in two taps and the reminder texts mean far fewer no-shows." },
  { id: "t11", author: "Nadia Haddad", role: "Owner", company: "Harbor & Pine Dental (demo)", rating: 4, source: "Google", date: "2026-05-20", tags: ["Branding"], quote: "Clean, friendly branding that doesn't feel like every other dental practice. We'd have liked more logo options in the first round, but the final one is perfect." },
  { id: "t12", author: "Kenji Watanabe", role: "Engineering manager", company: "Studio Kettle (demo)", rating: 5, source: "G2", date: "2026-04-08", tags: ["Product UI", "Support"], verified: true, highlight: "accessible by default", quote: "Components that are accessible by default saved our team weeks. Keyboard support, focus states, screen reader labels — it's all there and documented." },
];

export function TestimonialWallDemo({ variant = "paper" }: { variant?: "paper" | "ink" }) {
  return (
    <div>
      <TestimonialWall
        testimonials={T}
        variant={variant}
        eyebrow="Kind words"
        title="Small businesses, real results."
        description="Filter by topic or star rating, search the reviews, or sort by the highest rated."
        pageSize={6}
      />
      <p className="mt-3 text-xs text-black/65">Demo content: fictional customers and businesses, for showing the layout only.</p>
    </div>
  );
}
