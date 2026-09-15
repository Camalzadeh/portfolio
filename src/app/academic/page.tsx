import { getPortfolioData } from "@/lib/portfolio-data";
import AcademicClient from "./AcademicClient";

// Elementlər kateqoriya daxilində ən yenidən köhnəyə sıralanır. Köhnə kod bunu
// brauzerdə edirdi; burada serverdə edilir, çünki nəticə hər ziyarətçi üçün
// eynidir və ISR keşinə düşür.
export default async function AcademicPage() {
    const data = await getPortfolioData();
    const categories = data.academic.categories.map((cat) => ({
        ...cat,
        items: [...cat.items].sort(
            (a, b) => (b.date?.year ?? 0) - (a.date?.year ?? 0),
        ),
    }));
    return <AcademicClient categories={categories} />;
}
