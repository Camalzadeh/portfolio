// SERVER komponenti. Data burada, serverdə oxunur; client-ə yalnız bu
// səhifənin göstərdiyi dörd element keçir.
//
// Sıralama da SQL-dədir. Köhnə kod `sort_date` adlı sahəyə görə sıralayırdı —
// o sahə MƏNBƏ DATASINDA HEÇ VAXT OLMAYIB, yəni müqayisə həmişə boş sətirlər
// arasında gedirdi və sıralama əslində heç nə etmirdi. İndi sıra `sort_index`
// ilə bazadan gəlir və admin panelindən idarə olunacaq.
import { getPortfolioData } from "@/lib/portfolio-data";
import ExperienceClient from "./ExperienceClient";

export default async function ExperiencePage() {
    const data = await getPortfolioData();
    return <ExperienceClient items={data.experience.items} />;
}
