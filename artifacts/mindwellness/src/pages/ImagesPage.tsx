import { useState, useCallback } from "react";
import { Lightbulb, X, ChevronLeft, ChevronRight } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { PageShell } from "@/components/layout/PageShell";
import { Button } from "@/components/ui/button";

// ─── IMAGE HELPER ─────────────────────────────────────────────────────────────
// Tries extensions in order: the one you specified first, then fallbacks.
// This means even if your file is saved as .jpg but coded as .png, it will work.
const base = (import.meta.env.BASE_URL ?? "/").replace(/\/$/, "");

// Build src with the specified extension
const img = (file: string) => `${base}/${file}`;
//                                      no subfolder — files are directly in public/

// All extensions we try in order
const EXT_FALLBACKS = [".jpg", ".jpeg", ".png", ".webp"];

/**
 * Returns the next src to try, or null if all extensions are exhausted.
 * Handles filenames WITH spaces (e.g. "African elephant.jpg").
 */
function getNextSrc(currentSrc: string, alt: string): string | null {
  try {
    // Decode URL-encoded src to get actual filename
    const decoded = decodeURIComponent(currentSrc);
    const withoutQuery = decoded.split("?")[0];
    const currentExt = withoutQuery.match(/\.[^/.]+$/)?.[0]?.toLowerCase() ?? "";
    const basePath = withoutQuery.replace(/\.[^/.]+$/, "");
    const idx = EXT_FALLBACKS.indexOf(currentExt);
    if (idx === -1 || idx + 1 >= EXT_FALLBACKS.length) return null;
    return basePath + EXT_FALLBACKS[idx + 1];
  } catch {
    return null;
  }
}

function getPlaceholder(alt: string) {
  return `https://placehold.co/400x400/e2e8f0/94a3b8?text=${encodeURIComponent(alt)}`;
}

// ─── SMART IMAGE COMPONENT ───────────────────────────────────────────────────
// Automatically tries all extensions before showing placeholder.
// Also handles filenames with spaces by URL-encoding them properly.
interface SmartImgProps {
  src: string;
  alt: string;
  className?: string;
  loading?: "lazy" | "eager";
}

function SmartImg({ src, alt, className, loading = "lazy" }: SmartImgProps) {
  // Encode spaces and special chars in the filename part only
  const encodeSrc = (rawSrc: string) => {
    try {
      const url = new URL(rawSrc, window.location.origin);
      // Re-encode just the pathname segments
      url.pathname = url.pathname.split("/").map((seg) => encodeURIComponent(decodeURIComponent(seg))).join("/");
      return url.pathname + url.search;
    } catch {
      return rawSrc;
    }
  };

  const handleError = useCallback((e: React.SyntheticEvent<HTMLImageElement>) => {
    const el = e.target as HTMLImageElement;
    const next = getNextSrc(el.src, alt);
    if (next) {
      el.src = encodeSrc(next);
    } else {
      el.src = getPlaceholder(alt);
    }
  }, [alt]);

  return (
    <img
      src={encodeSrc(src)}
      alt={alt}
      className={className}
      loading={loading}
      onError={handleError}
    />
  );
}

// ─── TYPES ───────────────────────────────────────────────────────────────────
type Category = "wild" | "animation" | "old_age";

interface ImageItem {
  id:          string;
  src:         string;
  alt:         string;
  description: string;
  note?:       string;
  category:    Category;
}

const AVAILABLE_ASSETS = new Set([
  "African elephant.jpg", "Ancient castle.jpg", "Bald eagle.jpg", "Candaian lynx.jpg",
  "Cyberpunk city copy.jpg", "Cyberpunk city.jpg", "Dolphin.jpg.jpg", "Flamingo.jpg",
  "Histroical library.jpg", "Lion.jpg", "Liquid metal.jpg", "Macaw.jpg", "Peacock.jpg",
  "Robot garden.jpg", "Roman city.jpg", "Tiger.jpg", "Tree.jpg", "Victorian street.jpg",
  "penguin.jpg", "space_nebulla.jpg", "underwater city.jpg",
]);

// ─── IMAGE DATA ──────────────────────────────────────────────────────────────
// IMPORTANT: File naming rules for your /public/images/ folder:
//   • Spaces in filenames are fine — SmartImg encodes them automatically.
//   • Extension doesn't have to match exactly — fallback tries jpg→jpeg→png→webp.
//   • Names below should match your actual filenames as closely as possible
//     (especially the part before the extension).
//
// Files confirmed in your public folder from the screenshot:
//   African elephant.jpg, Lion.jpg, Macaw.jpg, Peacock.jpg,
//   Cyberpunk city copy.jpg, Cyberpunk city.jpg, Tiger.jpg
//
// For ALL other images: the src below starts with .jpg so the fallback chain
// will auto-try .jpeg → .png → .webp before showing a placeholder.
// ─────────────────────────────────────────────────────────────────────────────
const allImagesData: ImageItem[] = [
  // ── WILD / NATURE (24) ──────────────────────────────────────────────────
  // Files confirmed in your public folder — using exact names with spaces:
  { id:"w01", src:img("wild_horse.jpg"),          alt:"Arabian Horse",         description:"An ancient Arabian horse galloping at sunset.",                     category:"wild" },
  { id:"w02", src:img("Tiger.jpg"),               alt:"Bengal Tiger",          description:"A majestic Royal Bengal tiger in a dense jungle.",                  note:"Notice the tiger's stillness—strength can include patience, boundaries, and calm observation.", category:"wild" },
  { id:"w03", src:img("African elephant.jpg"),    alt:"African Elephant",      description:"A grand African elephant crossing the savannah.",                   category:"wild" },
  { id:"w04", src:img("Lion.jpg"),                alt:"African Lion",          description:"A proud lion surveying golden grasslands at dusk.",                  category:"wild" },
  { id:"w05", src:img("wild_wolf.jpg"),           alt:"Grey Wolf",             description:"A lone grey wolf howling under a full moon.",                       category:"wild" },
  { id:"w06", src:img("Bald eagle.jpg"),          alt:"Bald Eagle",            description:"A bald eagle soaring over a misty mountain valley.",                category:"wild" },
  { id:"w07", src:img("Dolphin.jpg.jpg"),         alt:"Bottlenose Dolphin",    description:"Dolphins leaping through sparkling ocean waves.",                   category:"wild" },
  { id:"w08", src:img("wild_fox.jpg"),            alt:"Red Fox",               description:"A red fox trotting through an autumn forest.",                      category:"wild" },
  { id:"w09", src:img("wild_bear.jpg"),           alt:"Grizzly Bear",          description:"A grizzly bear fishing in a pristine mountain stream.",             category:"wild" },
  { id:"w10", src:img("wild_deer.jpg"),           alt:"White-tailed Deer",     description:"A graceful deer emerging from a morning mist.",                     category:"wild" },
  { id:"w11", src:img("wild_leopard.jpg"),        alt:"Snow Leopard",          description:"A snow leopard resting on an icy Himalayan ledge.",                 category:"wild" },
  { id:"w12", src:img("wild_whale.jpg"),          alt:"Blue Whale",            description:"A blue whale breaching in the open Pacific ocean.",                 category:"wild" },
  { id:"w13", src:img("penguin.jpg"),             alt:"Emperor Penguin",       description:"A colony of emperor penguins in Antarctica.",                       category:"wild" },
  { id:"w14", src:img("wild_giraffe.jpg"),        alt:"Giraffe",               description:"A towering giraffe grazing from an acacia tree.",                   category:"wild" },
  { id:"w15", src:img("Macaw.jpg"),               alt:"Macaw Parrot",          description:"A vibrant macaw parrot in the Amazon rainforest.",                  category:"wild" },
  { id:"w16", src:img("wild_cheetah.jpg"),        alt:"Cheetah",               description:"A cheetah sprinting across the Serengeti plains.",                  category:"wild" },
  { id:"w17", src:img("wild_gorilla.jpg"),        alt:"Mountain Gorilla",      description:"A mountain gorilla in the misty forests of Rwanda.",                category:"wild" },
  { id:"w18", src:img("Flamingo.jpg"),            alt:"Flamingo",              description:"Pink flamingos wading in a shimmering salt lake.",                  category:"wild" },
  { id:"w19", src:img("Peacock.jpg"),             alt:"Peacock",               description:"A peacock displaying its magnificent iridescent plumage.",          category:"wild" },
  { id:"w20", src:img("wild_octopus.jpg"),        alt:"Giant Octopus",         description:"A giant octopus gliding through a coral reef.",                     category:"wild" },
  { id:"w21", src:img("Candaian lynx.jpg"), alt:"Canadian Lynx", description:"A Canadian lynx stepping silently through deep snow.", note:"Let this quiet image remind you that progress does not always need noise or speed.", category:"wild" },
  { id:"w22", src:img("wild_bison.jpg"),          alt:"American Bison",        description:"A herd of bison roaming the American great plains.",                category:"wild" },
  { id:"w23", src:img("wild_manta.jpg"),          alt:"Manta Ray",             description:"A giant manta ray gliding through crystal-clear tropical waters.",  category:"wild" },
  { id:"w24", src:img("wild_orangutan.jpg"),      alt:"Orangutan",             description:"An orangutan swinging through the Borneo rainforest canopy.",       category:"wild" },

  // ── DIGITAL / ANIMATION (23) ────────────────────────────────────────────
  // "Cyberpunk city.jpg" confirmed in public folder:
  { id:"a01", src:img("anim_abstract_geometric.jpg"),   alt:"Abstract Geometric",    description:"Pure geometric forms and vibrant AI-generated colors.",            category:"animation" },
  { id:"a02", src:img("Cyberpunk city.jpg"),            alt:"Cyberpunk City",        description:"A neon-drenched futuristic cityscape at midnight.",                category:"animation" },
  { id:"a03", src:img("space_nebulla.jpg"),             alt:"Space Nebula",          description:"A breathtaking cosmic nebula filled with swirling stardust.",      category:"animation" },
  { id:"a04", src:img("anim_crystal_cave.jpg"),         alt:"Crystal Cave",          description:"A magical cave of glowing crystals and ethereal light.",           category:"animation" },
  { id:"a05", src:img("anim_dragon.jpg"),               alt:"Digital Dragon",        description:"A majestic dragon rendered in vivid digital brushstrokes.",        category:"animation" },
  { id:"a06", src:img("anim_enchanted_forest.jpg"),     alt:"Enchanted Forest",      description:"A glowing enchanted forest with fairy lights and fireflies.",      category:"animation" },
  { id:"a07", src:img("anim_ocean_mandala.jpg"),        alt:"Ocean Mandala",         description:"An intricate ocean-themed mandala with fractal patterns.",         category:"animation" },
  { id:"a08", src:img("anim_aurora.jpg"),               alt:"Digital Aurora",        description:"The Northern Lights reimagined as a digital art masterpiece.",     category:"animation" },
  { id:"a09", src:img("Robot garden.jpg"),              alt:"Robot Garden",          description:"A peaceful garden where robots and flowers coexist.",              category:"animation" },
  { id:"a10", src:img("Liquid metal.jpg"),         alt:"Liquid Metal",          description:"Flowing liquid metal in abstract sculptural forms.",               note:"Notice how form is able to change without losing identity—an image for flexibility during difficult transitions.", category:"animation" },
  { id:"a11", src:img("anim_galaxy_portal.jpg"),        alt:"Galaxy Portal",         description:"A swirling portal opening into a distant galaxy.",                 category:"animation" },
  { id:"a12", src:img("underwater city.jpg"),           alt:"Underwater City",       description:"A futuristic city thriving beneath ocean waves.",                  category:"animation" },
  { id:"a13", src:img("anim_phoenix.jpg"),              alt:"Digital Phoenix",       description:"A phoenix rising from digital flames in a blaze of color.",        category:"animation" },
  { id:"a14", src:img("anim_floating_islands.jpg"),     alt:"Floating Islands",      description:"Mystical islands floating among clouds in a pastel sky.",          category:"animation" },
  { id:"a15", src:img("Tree.jpg"),                      alt:"Fractal Tree",          description:"An infinite fractal tree branching into mathematical beauty.",     category:"animation" },
  { id:"a16", src:img("anim_steampunk_clock.jpg"),      alt:"Steampunk Clock",       description:"An ornate steampunk clockwork machine in golden detail.",          category:"animation" },
  { id:"a17", src:img("anim_neon_butterfly.jpg"),       alt:"Neon Butterfly",        description:"A butterfly made of pure light and neon color.",                   category:"animation" },
  { id:"a18", src:img("anim_digital_samurai.jpg"),      alt:"Digital Samurai",       description:"A samurai warrior painted in bold digital ink strokes.",           category:"animation" },
  { id:"a19", src:img("anim_glitch_portrait.jpg"),      alt:"Glitch Portrait",       description:"A human face fragmented in a beautiful glitch art style.",         category:"animation" },
  { id:"a20", src:img("anim_bioluminescent.jpg"),       alt:"Bioluminescent Sea",    description:"A bioluminescent ocean glowing with living blue light.",           category:"animation" },
  { id:"a21", src:img("anim_voxel_city.jpg"),           alt:"Voxel City",            description:"A colourful miniature city built entirely from voxel cubes.",      category:"animation" },
  { id:"a22", src:img("anim_dreamscape.jpg"),           alt:"Dreamscape",            description:"A surreal dreamscape where gravity and logic cease to exist.",     category:"animation" },
  { id:"a23", src:img("anim_quantum_wave.jpg"),         alt:"Quantum Wave",          description:"Quantum particles forming elegant wave interference patterns.",    category:"animation" },
  { id:"a24", src:img("Cyberpunk city copy.jpg"), alt:"Cyberpunk Skyline Copy", description:"An alternate neon cyberpunk skyline with saturated midnight colors.", note:"Let the scene symbolize a new perspective: a familiar place can feel different when you change the light you view it through.", category:"animation" },

  // ── HISTORICAL / OLD AGE (23) ────────────────────────────────────────────
  { id:"o01", src:img("old_couple.jpg"),               alt:"Elderly Couple",        description:"A peaceful sepia-toned photograph of an elderly couple.",         category:"old_age" },
  { id:"o02", src:img("Victorian street.jpg"),        alt:"Victorian Street",      description:"A busy Victorian-era cobblestone street at twilight.",             category:"old_age" },
  { id:"o03", src:img("Histroical library.jpg"),      alt:"Ancient Library",       description:"A vast ancient library filled with towering shelves of scrolls.", category:"old_age" },
  { id:"o04", src:img("Roman city.jpg"),              alt:"Roman Forum",           description:"The grandeur of the Roman Forum in its golden age.",               category:"old_age" },
  { id:"o05", src:img("Silk worm.jpg"),            alt:"Silk Road",             description:"Merchants traveling the ancient Silk Road with laden camels.",     category:"old_age" },
  { id:"o06", src:img("old_samurai_dojo.jpg"),         alt:"Samurai Dojo",          description:"A traditional Japanese samurai dojo in the Edo period.",          category:"old_age" },
  { id:"o07", src:img("old_greek_temple.jpg"),         alt:"Greek Temple",          description:"The Parthenon standing pristine under an Athenian sky.",           category:"old_age" },
  { id:"o08", src:img("old_venice_canal.jpg"),         alt:"Venice Canal",          description:"Gondoliers navigating candlelit Venice canals at dusk.",           category:"old_age" },
  { id:"o09", src:img("old_castle_medieval.jpg"),      alt:"Medieval Castle",       description:"A stone medieval castle surrounded by a misty moat.",             category:"old_age" },
  { id:"o10", src:img("old_aztec_pyramid.jpg"),        alt:"Aztec Pyramid",         description:"The grand Aztec pyramid of Tenochtitlan at its peak.",            category:"old_age" },
  { id:"o11", src:img("old_viking_ship.jpg"),          alt:"Viking Longship",       description:"A Viking longship cutting through stormy North Atlantic seas.",    category:"old_age" },
  { id:"o12", src:img("old_pharaoh_throne.jpg"),       alt:"Pharaoh's Throne",      description:"An Egyptian pharaoh seated on a golden throne in Memphis.",       category:"old_age" },
  { id:"o13", src:img("old_chinese_dynasty.jpg"),      alt:"Tang Dynasty Court",    description:"The splendour of the Tang Dynasty imperial court.",                category:"old_age" },
  { id:"o14", src:img("old_mughal_garden.jpg"),        alt:"Mughal Garden",         description:"A breathtaking Mughal garden with fountains and marble paths.",   category:"old_age" },
  { id:"o15", src:img("old_renaissance_studio.jpg"),   alt:"Renaissance Studio",    description:"A Renaissance master painter at work in a sunlit studio.",        category:"old_age" },
  { id:"o16", src:img("old_ottoman_bazaar.jpg"),       alt:"Ottoman Bazaar",        description:"A vibrant Ottoman grand bazaar filled with spices and silk.",      category:"old_age" },
  { id:"o17", src:img("old_mayan_jungle.jpg"),         alt:"Mayan Temple",          description:"A Mayan temple emerging from a dense jungle canopy.",             category:"old_age" },
  { id:"o18", src:img("old_persian_palace.jpg"),       alt:"Persian Palace",        description:"The opulent halls of a Persian palace adorned with mosaics.",     category:"old_age" },
  { id:"o19", src:img("old_colonial_harbor.jpg"),      alt:"Colonial Harbour",      description:"A colonial harbour filled with tall wooden sailing ships.",        category:"old_age" },
  { id:"o20", src:img("old_celtic_village.jpg"),       alt:"Celtic Village",        description:"A Celtic hillside village under a dramatic stormy sky.",          category:"old_age" },
  { id:"o21", src:img("old_edo_japan.jpg"),            alt:"Edo Japan Street",      description:"A lantern-lit street in Edo-period Japan at cherry blossom time.",category:"old_age" },
  { id:"o22", src:img("old_byzantine_church.jpg"),     alt:"Byzantine Church",      description:"A Byzantine church glowing with golden mosaic icons.",            category:"old_age" },
  { id:"o23", src:img("old_inca_citadel.jpg"),         alt:"Inca Citadel",          description:"Machu Picchu-style Inca citadel at sunrise in the Andes.",        category:"old_age" },
  { id:"o24", src:img("Ancient castle.jpg"), alt:"Ancient Castle", description:"A historic castle rising from a dramatic landscape.", note:"A castle is strong because it has foundations. Name one foundation—rest, trust, discipline, or friendship—that supports you.", category:"old_age" },
];

export const imagesData: ImageItem[] = allImagesData
  .filter((item) => {
    const filename = decodeURIComponent(item.src.split("/").pop()?.split("?")[0] ?? "");
    return AVAILABLE_ASSETS.has(filename);
  })
  .map((item) => ({
    ...item,
    note: item.note ?? "Take one slow breath while looking at this image. Notice one detail, one feeling, and one gentle thought you want to carry forward.",
  }));

// ─── SECTIONS CONFIG ─────────────────────────────────────────────────────────
const SECTIONS: { category: Category; title: string; subtitle: string }[] = [
  { category: "wild",      title: "🌿 Nature & Wildlife",  subtitle: "The untamed beauty of the natural world" },
  { category: "animation", title: "🎨 Digital Art",         subtitle: "AI-generated and digital masterpieces"   },
  { category: "old_age",   title: "🏛️ Historical Worlds",  subtitle: "Windows into history and ancient glory"  },
];

// ─── MAIN PAGE ────────────────────────────────────────────────────────────────
export default function ImagesPage() {
  const [selected, setSelected]   = useState<ImageItem | null>(null);
  const [selectedIdx, setSelectedIdx] = useState<number>(0);

  // All items flat — used for prev/next navigation in lightbox
  const allItems = imagesData;

  const openLightbox = (image: ImageItem) => {
    const idx = allItems.findIndex((i) => i.id === image.id);
    setSelected(image);
    setSelectedIdx(idx);
  };

  const goNext = (e: React.MouseEvent) => {
    e.stopPropagation();
    const nextIdx = (selectedIdx + 1) % allItems.length;
    setSelected(allItems[nextIdx]);
    setSelectedIdx(nextIdx);
  };

  const goPrev = (e: React.MouseEvent) => {
    e.stopPropagation();
    const prevIdx = (selectedIdx - 1 + allItems.length) % allItems.length;
    setSelected(allItems[prevIdx]);
    setSelectedIdx(prevIdx);
  };

  const renderSection = (category: Category, title: string, subtitle: string) => {
    const items = imagesData.filter((img) => img.category === category);
    return (
      <section key={category} className="py-10">
        <div className="mb-6">
          <h2 className="text-3xl font-bold text-slate-800">{title}</h2>
          <p className="text-slate-500 mt-1">{subtitle}</p>
          <p className="text-xs text-slate-400 mt-0.5">{items.length} images</p>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
          {items.map((image) => (
            <motion.div
              key={image.id}
              layoutId={`img-${image.id}`}
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              className="rounded-xl overflow-hidden border border-slate-100 cursor-pointer bg-white shadow-sm hover:shadow-md transition-shadow group"
              onClick={() => openLightbox(image)}
            >
              <div className="aspect-square overflow-hidden bg-slate-100 relative">
                <SmartImg
                  src={image.src}
                  alt={image.alt}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                  loading="lazy"
                />
              </div>
              <div className="p-2">
                <p className="text-xs font-semibold text-slate-700 truncate">{image.alt}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </section>
    );
  };

  return (
    <PageShell title="Visual Sanctuary" icon={Lightbulb}>
      <div className="max-w-7xl mx-auto px-4 pb-20">
        {SECTIONS.map(({ category, title, subtitle }) =>
          renderSection(category, title, subtitle)
        )}
      </div>

      {/* ── LIGHTBOX ── */}
      <AnimatePresence>
        {selected && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelected(null)}
            className="fixed inset-0 z-[999] flex items-center justify-center p-4 bg-black/90 backdrop-blur-md"
          >
            {/* Prev button */}
            <button
              onClick={goPrev}
              className="absolute left-4 top-1/2 -translate-y-1/2 z-10 bg-white/10 hover:bg-white/25 text-white rounded-full p-3 transition-colors"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>

            {/* Next button */}
            <button
              onClick={goNext}
              className="absolute right-4 top-1/2 -translate-y-1/2 z-10 bg-white/10 hover:bg-white/25 text-white rounded-full p-3 transition-colors"
            >
              <ChevronRight className="w-6 h-6" />
            </button>

            <motion.div
              key={selected.id}
              layoutId={`img-${selected.id}`}
              onClick={(e) => e.stopPropagation()}
              className="max-w-5xl w-full flex flex-col lg:flex-row gap-8 items-center"
            >
              <div className="w-full lg:w-2/3 rounded-3xl overflow-hidden shadow-2xl bg-slate-900">
                <SmartImg
                  src={selected.src}
                  alt={selected.alt}
                  className="w-full object-contain max-h-[70vh]"
                  loading="eager"
                />
              </div>
              <div className="w-full lg:w-1/3 text-white space-y-4">
                <p className="text-xs uppercase tracking-widest text-white/40 font-semibold">
                  {selectedIdx + 1} / {allItems.length}
                </p>
                <h2 className="text-3xl font-bold">{selected.alt}</h2>
                <p className="text-lg opacity-80 leading-relaxed">{selected.description}</p>
                <div className="rounded-2xl border border-white/15 bg-white/10 p-4">
                  <p className="text-xs uppercase tracking-widest text-white/50 mb-2 font-bold">Mindful note</p>
                  <p className="text-sm leading-relaxed text-white/90">{selected.note}</p>
                </div>
                <Button
                  variant="secondary"
                  className="w-full py-6 text-base font-semibold"
                  onClick={() => setSelected(null)}
                >
                  <X className="w-4 h-4 mr-2" /> Close
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </PageShell>
  );
}