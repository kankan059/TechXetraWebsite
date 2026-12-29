import galleryManifest from "./gallery-manifest.json";

export type ImageItem = {
  src: string;
  alt: string;
};

const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME?.trim() || "zbayvhfd";
const baseUrl = `https://res.cloudinary.com/${cloudName}/image/upload`;

export function getGalleryPhotos() {
  return galleryManifest.map(({ publicId, alt }) => {
    const assetPath = publicId.split("/").map(encodeURIComponent).join("/");

    return {
      id: publicId,
      title: alt || "TechXetra gallery photo",
      thumbnailSrc: `${baseUrl}/c_fill,g_auto,w_640,h_480,f_auto,q_auto/${assetPath}`,
      src: `${baseUrl}/c_limit,w_1600,f_auto,q_auto/${assetPath}`,
      width: 640,
      height: 480,
    };
  });
}
