import { BottomDock } from "@/components/layout/BottomDock";
import { Navbar } from "@/components/layout/Navbar";
import Chatbot from "@/components/Chatbot";

export default function ChatPage() {
  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-teal-50/40 pb-32">
      <Navbar />
      <div className="px-3 pb-8 pt-24 sm:px-6">
        <div className="mx-auto mb-4 max-w-6xl">
          <h1 className="text-xl font-semibold text-slate-800 sm:text-2xl">A little space to think</h1>
          <p className="mt-1 text-sm text-slate-500">
            Explore a question, talk something through, or ask for a plan when you need one.
          </p>
        </div>
        <Chatbot />
      </div>
      <BottomDock />
    </main>
  );
}
