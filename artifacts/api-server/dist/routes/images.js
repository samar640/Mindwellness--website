import { Router } from "express";
const router = Router();
// We define the data here so the API has something to send back
const imagesData = [
    {
        src: "images/wild_horse.png",
        alt: "Ancient Arabian Horse",
        description: "An ancient Arabian horse galloping through a desert landscape at sunset.",
        category: "wild",
    },
    {
        src: "images/anim_abstract_geometric.png",
        alt: "Abstract Geometric AI Art",
        description: "Abstract AI art featuring pure geometric forms and precise lines.",
        category: "animation",
    }
    // Add other items as needed
];
// This now returns the ACTUAL data, preventing 404s on data fetch
router.get("/", (_req, res) => {
    try {
        res.status(200).json(imagesData);
    }
    catch (error) {
        res.status(500).json({ error: "Failed to load images" });
    }
});
export default router;
