import Link from "next/link";
import { ArrowRight, Check, Eye, FlaskConical, Layers3, ShieldCheck } from "lucide-react";

import { FeatureCard } from "@/components/site/feature-card";
import { SectionHeading } from "@/components/site/section-heading";
import { TopologyPreview } from "@/components/site/topology-preview";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { isLocale, type Locale } from "@/lib/i18n";

const learningLoop = [
  {
    icon: Eye,
    title: "See the concept",
    description:
      "Start with a clear explanation, an analogy, and a visual model before touching configuration.",
  },
  {
    icon: FlaskConical,
    title: "Try the behavior",
    description:
      "Run a bounded experiment and inspect the actual events produced by the learning model.",
  },
  {
    icon: ShieldCheck,
    title: "Troubleshoot it",
    description:
      "Break a safe scenario, use evidence, and build the habit of explaining why a network works.",
  },
];

const foundationPromises = [
  "Original explanations reviewed for technical accuracy",
  "Interactive experiences that show frames and events",
  "A path from beginner foundations to professional networks",
];

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;

  if (!isLocale(locale)) {
    return null;
  }

  return <HomeContent locale={locale} />;
}

function HomeContent({ locale }: { locale: Locale }) {
  return (
    <main>
      <section className="relative border-b border-border/70">
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(133,176,204,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(133,176,204,0.05)_1px,transparent_1px)] bg-[size:42px_42px] [mask-image:linear-gradient(to_bottom,black,transparent_90%)]" />
        <Container className="relative grid gap-12 py-16 sm:py-24 lg:grid-cols-[1.02fr_0.98fr] lg:items-center lg:gap-16 lg:py-28">
          <div>
            <Badge>Foundation release · English</Badge>
            <h1 className="mt-6 max-w-3xl text-5xl font-semibold leading-[1.03] tracking-[-0.045em] text-foreground sm:text-6xl lg:text-7xl">
              See the network, not just the answer.
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-muted sm:text-xl">
              NETLAB is being built to teach networking through explanations, visible packet
              behavior, practical labs, and evidence-led troubleshooting.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link className={buttonVariants({ size: "lg" })} href={`/${locale}/courses`}>
                Explore the foundation <ArrowRight aria-hidden="true" className="size-4" />
              </Link>
              <Link
                className={buttonVariants({ variant: "secondary", size: "lg" })}
                href={`/${locale}/labs/network-simulator/`}
              >
                Open the simulator
              </Link>
            </div>
            <ul className="mt-9 grid gap-3 text-sm text-muted sm:grid-cols-3 lg:grid-cols-1">
              {foundationPromises.map((promise) => (
                <li className="flex items-start gap-2" key={promise}>
                  <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary" />
                  <span>{promise}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-3xl border border-border bg-black/10 p-3 shadow-2xl shadow-black/30 sm:p-4">
            <div className="mb-3 flex items-center justify-between gap-4 px-2 text-xs uppercase tracking-[0.18em] text-muted">
              <span>First network model</span>
              <span className="text-primary">Two PCs · one switch</span>
            </div>
            <TopologyPreview />
          </div>
        </Container>
      </section>

      <section className="py-20 sm:py-28">
        <Container>
          <SectionHeading
            eyebrow="Learning loop"
            title="Understand first. Configure with evidence."
            description="The platform is designed so a learner can build a mental model before being asked to change a setting. Each future topic will connect explanation, visualization, experimentation, practice, and assessment."
          />
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {learningLoop.map((item) => {
              const Icon = item.icon;
              return (
                <FeatureCard
                  description={item.description}
                  eyebrow={<Icon aria-hidden="true" className="mb-2 size-5" />}
                  key={item.title}
                  title={item.title}
                />
              );
            })}
          </div>
        </Container>
      </section>

      <section className="border-y border-border/70 bg-black/10 py-20 sm:py-28">
        <Container className="grid gap-10 lg:grid-cols-[0.82fr_1.18fr] lg:items-center">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-accent">
              What comes first
            </p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
              A small, truthful simulator.
            </h2>
            <p className="mt-4 text-base leading-8 text-muted">
              The first practical experience models two computers communicating through one Ethernet
              switch. You will be able to inspect MAC learning, broadcast forwarding, ARP, IPv4
              configuration, and ICMP ping before routers or VLANs enter the curriculum.
            </p>
            <Link
              className={buttonVariants({
                variant: "ghost",
                className: "mt-6 px-0 hover:bg-transparent",
              })}
              href={`/${locale}/paths/`}
            >
              View the learning path plan <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <FeatureCard
              description="A fixed topology keeps the first experience understandable and makes every emitted frame explainable."
              eyebrow="01 · Scope"
              title="Start with the LAN"
            />
            <FeatureCard
              description="Future English and Somali content will share stable concepts and technical terminology."
              eyebrow="02 · Language"
              title="Build for translation"
            />
            <FeatureCard
              description="Public lessons remain accessible; accounts are reserved for progress and saved private work."
              eyebrow="03 · Access"
              title="Learn openly"
            />
            <FeatureCard
              description="The browser foundation is separate from future real network emulation and infrastructure."
              eyebrow="04 · Trust"
              title="Know what is simulated"
            />
          </div>
        </Container>
      </section>

      <section className="py-20 sm:py-28">
        <Container>
          <div className="rounded-3xl border border-primary/20 bg-primary/[0.06] p-8 sm:p-12">
            <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
              <div className="max-w-2xl">
                <div className="flex items-center gap-3 text-primary">
                  <Layers3 aria-hidden="true" className="size-5" />
                  <span className="text-xs font-bold uppercase tracking-[0.2em]">
                    Build in public, verify in stages
                  </span>
                </div>
                <h2 className="mt-4 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
                  The first deterministic experiment is ready to run.
                </h2>
                <p className="mt-4 text-base leading-8 text-muted">
                  Browse the planned routes and try the live engine interface. Authentication,
                  persistence, and hosted evaluation will be introduced only after each later stage
                  is implemented and tested.
                </p>
              </div>
              <Link
                className={buttonVariants({ variant: "accent", size: "lg" })}
                href={`/${locale}/courses/`}
              >
                Open course foundation <ArrowRight aria-hidden="true" className="size-4" />
              </Link>
            </div>
          </div>
        </Container>
      </section>
    </main>
  );
}
