import { Lightbulb } from "lucide-react";
import { useState } from "react";
import { PageShell } from "@/components/layout/PageShell";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { upsertAlert } from "@/lib/alerts";

type Insight = { quote: string; meaning: string };
type InspirationGroup = { title: string; image: string; items: Insight[] };

const GROUPS: InspirationGroup[] = [
  {
    title: "Buddha",
    image: "https://images.unsplash.com/photo-1614956755976-d54f6e5f59d4?auto=format&fit=crop&w=900&q=80",
    items: [
      { quote: "Peace comes from within. Do not seek it without.", meaning: "Real calm starts from your inner mindset." },
      { quote: "What we think, we become.", meaning: "Your thoughts shape your habits and identity." },
      { quote: "Three things cannot be long hidden: the sun, the moon, and the truth.", meaning: "Truth eventually appears no matter what." },
      { quote: "Health is the greatest gift.", meaning: "Protecting body and mind is your strongest wealth." },
      { quote: "Every morning we are born again.", meaning: "You can reset your life each day." },
    ],
  },
  {
    title: "Swami Vivekananda",
    image: "https://images.unsplash.com/photo-1508672019048-805c876b67e2?auto=format&fit=crop&w=900&q=80",
    items: [
      { quote: "Arise, awake, and stop not till the goal is reached.", meaning: "Stay consistent until your mission is complete." },
      { quote: "Take risks in your life.", meaning: "Growth requires courage." },
      { quote: "Strength is life, weakness is death.", meaning: "Build emotional and physical strength daily." },
      { quote: "You cannot believe in God until you believe in yourself.", meaning: "Self-belief is foundational." },
      { quote: "Talk to yourself once in a day.", meaning: "Self-reflection keeps your direction clear." },
    ],
  },
  {
    title: "Martin Luther King Jr.",
    image: "https://images.unsplash.com/photo-1593113598332-cd288d649433?auto=format&fit=crop&w=900&q=80",
    items: [
      { quote: "Faith is taking the first step even when you don't see the whole staircase.", meaning: "Start now, clarity comes with movement." },
      { quote: "The time is always right to do what is right.", meaning: "Do the right thing without delay." },
      { quote: "Darkness cannot drive out darkness; only light can do that.", meaning: "Answer negativity with wisdom, not more negativity." },
      { quote: "Life's most persistent question is: What are you doing for others?", meaning: "Service gives life meaning." },
      { quote: "We must accept finite disappointment, but never lose infinite hope.", meaning: "Setbacks are temporary; hope is power." },
    ],
  },
  {
    title: "African Proverbs",
    image: "https://images.unsplash.com/photo-1466721591366-2d5fba72006d?auto=format&fit=crop&w=900&q=80",
    items: [
      { quote: "If you want to go fast, go alone. If you want to go far, go together.", meaning: "Long-term progress needs community." },
      { quote: "Smooth seas do not make skillful sailors.", meaning: "Hardships build capability." },
      { quote: "Wisdom is like a baobab tree; no one individual can embrace it.", meaning: "No one knows everything; learn from others." },
      { quote: "When there is no enemy within, the enemies outside cannot hurt you.", meaning: "Inner confidence protects you." },
      { quote: "A child who is not embraced by the village will burn it down to feel its warmth.", meaning: "People need belonging and care." },
    ],
  },
  {
    title: "Turkish Proverbs",
    image: "https://images.unsplash.com/photo-1524231757912-21f4fe3a7200?auto=format&fit=crop&w=900&q=80",
    items: [
      { quote: "A cup of coffee commits one to forty years of friendship.", meaning: "Small acts of warmth build long relationships." },
      { quote: "No road is long with good company.", meaning: "Support makes difficult journeys easier." },
      { quote: "Patience is bitter, but its fruit is sweet.", meaning: "Delayed rewards are often worth it." },
      { quote: "The one who tells the truth is chased out from nine villages.", meaning: "Truth can be uncomfortable but still valuable." },
      { quote: "Measure a thousand times and cut once.", meaning: "Think carefully before acting." },
    ],
  },
  {
    title: "Thoughts from Michael Jackson",
    image: "https://images.unsplash.com/photo-1511379938547-c1f69419868d?auto=format&fit=crop&w=900&q=80",
    items: [
      { quote: "I'm starting with the man in the mirror.", meaning: "Change starts with self-accountability." },
      { quote: "Lies run sprints, but the truth runs marathons.", meaning: "Truth wins over time." },
      { quote: "Let us dream of tomorrow where we can truly love from the soul.", meaning: "Lead with compassion and unity." },
      { quote: "The greatest education in the world is watching masters at work.", meaning: "Learn by observing excellence." },
      { quote: "In a world filled with hate, we must still dare to hope.", meaning: "Hope is resistance against negativity." },
    ],
  },
  {
    title: "Machiavelli",
    image: "https://images.unsplash.com/photo-1505664063603-28e48ca204eb?auto=format&fit=crop&w=900&q=80",
    items: [
      { quote: "Who wishes to be obeyed must know how to command.", meaning: "Leadership requires clarity and discipline." },
      { quote: "The first method for estimating intelligence is to look at the men he has around him.", meaning: "Your circle reflects your standards." },
      { quote: "Never attempt to win by force what can be won by deception.", meaning: "Strategy often beats raw power." },
      { quote: "Men are driven by two principal impulses, either by love or by fear.", meaning: "Human behavior usually follows emotion." },
      { quote: "The wise man does at once what the fool does finally.", meaning: "Take timely action instead of delaying." },
    ],
  },
  {
    title: "William Shakespeare",
    image: "https://images.unsplash.com/photo-1474932430478-367dbb6832c1?auto=format&fit=crop&w=900&q=80",
    items: [
      { quote: "To thine own self be true.", meaning: "Live in alignment with your values." },
      { quote: "Our doubts are traitors.", meaning: "Fear often blocks opportunities." },
      { quote: "The robbed that smiles steals something from the thief.", meaning: "Dignity can defeat hardship." },
      { quote: "Better three hours too soon than a minute too late.", meaning: "Punctual preparation prevents failure." },
      { quote: "Sweet are the uses of adversity.", meaning: "Painful moments can teach powerful lessons." },
    ],
  },
  {
    title: "APJ Abdul Kalam",
    image: "https://images.unsplash.com/photo-1455849318743-b2233052fcff?auto=format&fit=crop&w=900&q=80",
    items: [
      { quote: "Dream, dream, dream. Dreams transform into thoughts and thoughts result in action.", meaning: "Your vision becomes reality through consistent action." },
      { quote: "Excellence happens not by accident. It is a process.", meaning: "Greatness is built through daily discipline." },
      { quote: "If you fail, never give up because FAIL means First Attempt In Learning.", meaning: "Failure is a step in growth, not the end." },
      { quote: "Small aim is a crime.", meaning: "Think big and act with purpose." },
      { quote: "You have to dream before your dreams can come true.", meaning: "Clarity of vision comes first." },
    ],
  },
  {
    title: "Cristiano Ronaldo",
    image: "https://images.unsplash.com/photo-1517466787929-bc90951d0974?auto=format&fit=crop&w=900&q=80",
    items: [
      { quote: "Your love makes me strong, your hate makes me unstoppable.", meaning: "Use both support and criticism as fuel." },
      { quote: "Dreams are not what you see in your sleep, dreams are things which do not let you sleep.", meaning: "Real ambition keeps you awake with purpose." },
      { quote: "Talent without working hard is nothing.", meaning: "Effort is more important than raw skill." },
      { quote: "I don't have to show anything to anyone.", meaning: "Focus on your standards, not public approval." },
      { quote: "Dedication, hard work all the time, and belief.", meaning: "Consistency + belief create elite results." },
    ],
  },
  {
    title: "Muhammad Ali",
    image: "https://images.unsplash.com/photo-1546519638-68e109498ffc?auto=format&fit=crop&w=900&q=80",
    items: [
      { quote: "Don't count the days; make the days count.", meaning: "Focus on meaningful action every day." },
      { quote: "Impossible is temporary.", meaning: "Limits can be broken through persistence." },
      { quote: "He who is not courageous enough to take risks will accomplish nothing in life.", meaning: "Courage is required for progress." },
      { quote: "I hated every minute of training, but I said, don't quit.", meaning: "Discomfort is part of mastery." },
      { quote: "Service to others is the rent you pay for your room here on Earth.", meaning: "Greatness includes contribution." },
    ],
  },
];

export default function InspirationsPage() {
  const today = new Date().toISOString().slice(0, 10);
  return (
    <PageShell
      title="Inspirations"
      subtitle="Wisdom from world thinkers, with simple meanings you can use in daily life."
      number="09"
      color="bg-gradient-to-br from-amber-500 to-orange-600"
      icon={Lightbulb}
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6 relative">
        <div className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute top-0 left-0 w-72 h-72 rounded-full bg-amber-200/30 blur-3xl" />
          <div className="absolute top-1/3 right-0 w-80 h-80 rounded-full bg-orange-200/30 blur-3xl" />
          <div className="absolute bottom-0 left-1/4 w-72 h-72 rounded-full bg-yellow-200/30 blur-3xl" />
        </div>
        {GROUPS.map((group) => (
          <Card key={group.title} className="border-0 shadow-xl bg-white overflow-hidden">
            <InspirationCover src={group.image} title={group.title} />
            <div className="p-5 md:p-6">
              <h3 className="text-2xl font-display font-medium text-slate-900 mb-4">{group.title}</h3>
              <div className="space-y-3">
                {group.items.map((item, idx) => (
                  <div key={idx} className="rounded-xl border border-amber-100 bg-amber-50/60 p-4">
                    <p className="text-sm font-semibold text-slate-900">"{item.quote}"</p>
                    <p className="text-xs text-slate-600 mt-1">Meaning: {item.meaning}</p>
                    <Button
                      size="sm"
                      variant="outline"
                      className="mt-2 text-xs"
                      onClick={() => {
                        void upsertAlert({
                          entryKey: `inspiration-${today}-${group.title.replace(/\s+/g, "-").toLowerCase()}-${idx}`,
                          source: "inspirations",
                          title: "Inspiration saved",
                          detail: `${group.title}: ${item.quote.slice(0, 80)}...`,
                          route: "/inspirations",
                          entryDate: today,
                          reflection: item.meaning,
                          choice: group.title,
                        });
                      }}
                    >
                      Save to alerts
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          </Card>
        ))}
      </div>
    </PageShell>
  );
}

function InspirationCover({ src, title }: { src: string; title: string }) {
  const [broken, setBroken] = useState(false);
  if (broken) {
    return (
      <div className="w-full h-52 bg-gradient-to-br from-amber-200 via-orange-200 to-yellow-200 flex items-center justify-center">
        <p className="text-slate-700 font-display text-xl">{title}</p>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={title}
      className="w-full h-52 object-cover"
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setBroken(true)}
    />
  );
}
