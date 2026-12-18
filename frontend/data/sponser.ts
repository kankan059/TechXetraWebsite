export type Sponsor = {
  name: string;
  description: string;
  image: string;
  tier: string;
  placeholder?: boolean;
};

export const sponsors: Sponsor[] = [
  {
    placeholder: true,
    tier: "Title Sponsor",
    name: "Your Brand Here",
    description:
      "Be part of an experience that brings technology, creativity and people together.",
    image:
      "https://images.unsplash.com/photo-1620288627223-53302f4e8c74?w=600&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D",
  },
  {
    placeholder: true,
    tier: "Platinum Partners",
    name: "Built for What's Next",
    description:
      "Supporting new ideas, ambitious minds and the future of technology.",
    image:
      "https://images.unsplash.com/photo-1783630208950-973c0dc3d51f?w=600&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D",
  },
  {
    placeholder: true,
    tier: "Gold Partners",
    name: "Powering Possibilities",
    description:
      "Connecting brands with the next generation of creators and innovators.",
    image: "https://images.unsplash.com/photo-1602934445884-da0fa1c9d3b3?w=600&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D"
  },
  {
    placeholder: true,
    tier: "Community Partners",
    name: "pepsi",
    description:
      "Celebrating the people and communities that help ideas grow.",
    image: "https://images.unsplash.com/photo-1601158935942-52255782d322?w=600&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D"
  },
];
export const pastSponsors: Pick<Sponsor, "name" | "image">[] = [
  // Replace each placeholder with a sponsor name and a direct logo URL or /public-relative path.
  { name: "Bento Cakery", image: "https://i.postimg.cc/V6Qxj8zY/Screenshot-2027-12-14-002119.png" },
  { name: "State Bank of India", image: "https://i.postimg.cc/fLqYGwk4/Screenshot-2027-12-14-002635.png" },
  { name: "Canara Bank", image: "https://i.postimg.cc/cLGfyk1Q/Screenshot-2027-12-14-002728.png" },
  { name: "Dyna Solar", image: "https://i.postimg.cc/XJqCcTLh/Screenshot-2027-12-14-002803.png" },
  { name: "Kid Veda", image: "https://i.postimg.cc/QM4b3gyM/Screenshot-2027-12-14-002856.png" },
  { name: "Edona", image: "https://i.postimg.cc/x8KMcLg7/Screenshot-2027-12-14-002941.png" },
  { name: "Serve14", image: "https://i.postimg.cc/J7g2J8x2/serve14-(1).png" },
  { name: "Krafton India", image: "https://i.postimg.cc/4dcBQ7WN/Screenshot-2027-12-14-004031.png" },
  { name: "EaseMyTrip", image: "https://i.postimg.cc/4xnv1H35/Screenshot-2027-12-14-004200.png" },
  { name: "swaglok", image: "https://i.postimg.cc/JhZkTNCt/Screenshot-2027-12-14-004314.png" },
  { name: "myLearningCurve", image: "https://i.postimg.cc/RF3Vs9tZ/OIP.webp" },
  // { name: "myLearningCurve", image: "https://i.postimg.cc/RF3Vs9tZ/OIP.webp" },
  // { name: "myLearningCurve", image: "https://i.postimg.cc/RF3Vs9tZ/OIP.webp" },
];
