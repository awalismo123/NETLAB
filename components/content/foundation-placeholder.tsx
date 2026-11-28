import Link from "next/link";
import { ArrowLeft, ArrowRight, BookOpen, FlaskConical, Route } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Container } from "@/components/ui/container";
import type { Locale } from "@/lib/i18n";

const pageDetails = {
  courses: {
    icon: BookOpen,
    eyebrow: "Courses",
    title: "Learn the idea before you configure the device.",
    description:
      "The course library will organize networking from beginner fundamentals through professional practice. The first published unit will focus on Ethernet, MAC addresses, switching, ARP, IPv4, and ICMP ping.",
    cards: [
      ["Beginner foundations", "Vocabulary, interfaces, frames, and the local network."],
      ["LAN behavior", "See how a switch learns and forwards frames."],
      ["Next stages", "VLANs, routing, services, security, and provider networks come later."],
    ],
  },
  paths: {
    icon: Route,
    eyebrow: "Learning paths",
    title: "A deliberate route from first principles to professional networks.",
    description:
      "Paths will connect prerequisites, concept experiences, laboratories, troubleshooting challenges, and assessments. English is the first locale; the route model is prepared for Somali.",
    cards: [
      ["Understand", "Start with simple and technical explanations, analogy, and visual models."],
      ["Experiment", "Change one meaningful input and inspect the resulting behavior."],
      ["Prove it", "Use a lab, troubleshoot a fault, and complete a knowledge check."],
    ],
  },
  labs: {
    icon: FlaskConical,
    eyebrow: "Labs",
    title: "Practical work will show its evidence.",
    description:
      "The first browser laboratory will place two PCs on one Ethernet switch. One PC will have an incorrect IPv4 configuration, and the learner will use ARP, MAC learning, and ping evidence to repair it.",
    cards: [
      [
        "Browser-first",
        "No GNS3, Containerlab, virtual machines, or real network access in the MVP.",
      ],
      ["Visible events", "Inspect frames, broadcasts, unicast forwarding, ARP, and ICMP."],
      ["Safe failure", "Reset, retry, and learn from a bounded troubleshooting scenario."],
    ],
  },
} as const;

export function FoundationPlaceholder({
  locale,
  kind,
}: {
  locale: Locale;
  kind: keyof typeof pageDetails;
}) {
  const detail = pageDetails[kind];
  const Icon = detail.icon;

  return (
    <main className="py-16 sm:py-24">
      <Container>
        <div className="max-w-3xl">
          <Badge>
            <Icon aria-hidden="true" className="mr-2 size-3.5" />
            {detail.eyebrow} · foundation route
          </Badge>
          <h1 className="mt-6 text-4xl font-semibold tracking-tight text-foreground sm:text-6xl">
            {detail.title}
          </h1>
          <p className="mt-6 text-lg leading-8 text-muted">{detail.description}</p>
        </div>

        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {detail.cards.map(([title, description], index) => (
            <Card className="h-full bg-card/80" key={title}>
              <CardHeader>
                <span className="text-sm font-bold text-accent">0{index + 1}</span>
                <h2 className="text-xl font-semibold text-foreground">{title}</h2>
              </CardHeader>
              <CardContent>
                <p className="text-sm leading-7 text-muted">{description}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="mt-12 flex flex-wrap items-center gap-4 border-t border-border pt-8">
          <Link className={buttonVariants({ variant: "secondary" })} href={`/${locale}/`}>
            <ArrowLeft aria-hidden="true" className="size-4" />
            Back to home
          </Link>
          <Link
            className={buttonVariants({ variant: "primary" })}
            href={`/${locale}/lessons/how-do-two-computers-communicate/`}
          >
            Read the first lesson
            <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
          <p className="text-sm text-muted">
            This route is intentionally a foundation placeholder. No unfinished feature is presented
            as complete.
          </p>
        </div>
      </Container>
    </main>
  );
}
