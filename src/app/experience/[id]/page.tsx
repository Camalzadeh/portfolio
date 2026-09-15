import { notFound } from "next/navigation";
import { getPortfolioData } from "@/lib/portfolio-data";
import ExperienceDetailClient from "./ExperienceDetailClient";

export default async function ExperienceDetailPage(
    { params }: { params: Promise<{ id: string }> },
) {
    const { id } = await params;
    const data = await getPortfolioData();
    const item = data.experience.items.find((i) => i.id === id);

    // Köhnə versiya boş səhifəni 200 ilə qaytarırdı.
    if (!item) notFound();

    return <ExperienceDetailClient item={item} />;
}
