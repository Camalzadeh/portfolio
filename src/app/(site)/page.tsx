// SERVER komponenti.
//
// Ana səhifə əvvəl bütün dataset-i və bütün teq faylını import edirdi. İndi
// serverdə yalnız iki kiçik sorğu gedir: naviqasiya başlıqları və bacarıq
// kateqoriyaları. Elementlərin təsvirləri buraya ümumiyyətlə gəlmir.
import { getNavData, getTagData } from "@/lib/portfolio-data";
import HomeClient from "./HomeClient";

export default async function Home() {
  const [navData, tagData] = await Promise.all([getNavData(), getTagData()]);
  return <HomeClient navData={navData} skillCategories={tagData.skillCategories} />;
}
