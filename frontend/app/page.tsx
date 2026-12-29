import About from "@/components/sections/about/About";
import GalleryGlimpse from "@/components/sections/galary/GalleryGlimpse";
import { getGalleryPhotos } from "@/data/galary";
import EventGlimpse from "@/components/sections/events/EventGlimpse";
import Workshops from "@/components/sections/events/Workshops";
import ExodusHero from "@/components/sections/hero/ExodusHero";
import HeroQA from "@/components/sections/hero/HeroQA";
import { heroQuestions } from "@/data/info/hero-qa";

const highlights = [
  ["DSC_0098", "Singer performing under warm stage lights"],
  ["DSC_6775", "Classical dance performance"],
  ["DSC_0563", "Basketball players reaching for the ball"],
  ["DSC_0126", "Musician playing a blue electric guitar"],
  ["DSC07921", "Dancers performing in red costumes"],
  ["DSC07998", "Robot navigating a track"],
  ["DSC_0062", "Acoustic band performing on stage"],
];

export default function HomePage() {
  const gallery = getGalleryPhotos();
  const workshopPhotos = {
    front: { src: gallery.find(photo => photo.id === "DSC_0541")?.thumbnailSrc, alt: "Students gathered around tables at TechXetra" },
    back: { src: gallery.find(photo => photo.id === "DSC_0126")?.thumbnailSrc, alt: "Musician playing a blue electric guitar" },
  };
  const photos = highlights.flatMap(([id, alt]) => {
    const photo = gallery.find(item => item.id === id);
    return photo ? [{ src: photo.thumbnailSrc, alt }] : [];
  });
  return (
    <div className="">
      <main>

        <ExodusHero/>
        {/* <Hero/> */}
        <About />
        <EventGlimpse />
        <Workshops workshopPhotos={workshopPhotos} />
        <GalleryGlimpse photos={photos} />
        {/* <SponserGlimpse /> */}
        <HeroQA questions={heroQuestions} />
      </main>
    </div>
  );
}
