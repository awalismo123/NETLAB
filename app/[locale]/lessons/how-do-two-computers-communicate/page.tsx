import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { LessonArticle } from "@/components/lesson/lesson-article";
import { communicationLesson } from "@/content/lessons/en/how-two-computers-communicate";
import { isLocale, type Locale } from "@/lib/i18n";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;

  if (!isLocale(locale)) {
    return {};
  }

  return {
    title: communicationLesson.title,
    description: communicationLesson.description,
    alternates: {
      canonical: `/${locale}/lessons/${communicationLesson.slug}/`,
    },
  };
}

export default async function CommunicationLessonPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  if (!isLocale(locale)) {
    notFound();
  }

  return <LessonArticle lesson={communicationLesson} locale={locale as Locale} />;
}
