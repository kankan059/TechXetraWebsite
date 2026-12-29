import type { Metadata } from "next";
import Galarynew from "@/components/sections/galary/Galarynew";
import { getGalleryPhotos } from "@/data/galary";

export const metadata: Metadata = {
  title: "Gallery | TechXetra 2027",
  description: "Past performers, photographs and videos from TechXetra.",
};

export default function GalleryPage() {
  return (
    <main>
      <Galarynew galleryPhotos={getGalleryPhotos()} />
    </main>
  );
}