"use client";
import { useParams } from "next/navigation";
import data from "@/data/portfolio.json";
import ProjectDetailView from "@/components/ProjectDetailView";
import { useLanguage } from "@/context/LanguageContext";

export default function ProjectsDetailPage() {
    const { id } = useParams();
    const { t } = useLanguage();
    const projectsData = data.projects as any;

    // Filter to ONLY the requested project
    const project = projectsData.items.find((i: any) => i.id === id);

    if (!project) return (
        <div className="min-h-screen flex items-center justify-center bg-background">
            <h1 className="text-4xl font-black text-white opacity-20 uppercase tracking-[10px]">Project Not Found</h1>
        </div>
    );

    return (
        <ProjectDetailView project={project} />
    );
}
