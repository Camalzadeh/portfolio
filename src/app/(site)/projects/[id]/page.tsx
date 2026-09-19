import { notFound } from "next/navigation";
import { getPortfolioData } from "@/lib/portfolio-data";
import ProjectDetailView from "@/components/ProjectDetailView";

export default async function ProjectsDetailPage(
    { params }: { params: Promise<{ id: string }> },
) {
    const { id } = await params;
    const data = await getPortfolioData();
    const project = data.projects.items.find((i) => i.id === id);

    // Köhnə versiya "Project Not Found" yazısını 200 statusu ilə göstərirdi —
    // yəni axtarış motoru üçün bu, mövcud səhifə idi. İndi əsl 404-dür.
    if (!project) notFound();

    return <ProjectDetailView project={project} />;
}
