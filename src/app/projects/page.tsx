// SERVER komponenti. Client-ə yalnız altı layihə keçir.
import { getPortfolioData } from "@/lib/portfolio-data";
import ProjectsClient from "./ProjectsClient";

export default async function ProjectsPage() {
    const data = await getPortfolioData();
    const projects = [...data.projects.items].sort(
        (a, b) => (b.date?.year ?? 0) - (a.date?.year ?? 0),
    );
    return <ProjectsClient projects={projects} />;
}
