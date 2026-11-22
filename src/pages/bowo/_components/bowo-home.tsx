import { motion } from "motion/react";
import { Info } from "lucide-react";
import { STARTERS } from "../_lib/stages.ts";
import BowoOrb from "./bowo-orb.tsx";
import Composer, { type OutgoingAttachment } from "./composer.tsx";

type Props = { busy: boolean; onStart: (text: string, attachments?: OutgoingAttachment[]) => Promise<boolean> };

export default function BowoHome({ busy, onStart }: Props) {
  return (
    <section className="relative isolate overflow-hidden rounded-3xl bg-gradient-to-b from-primary via-primary to-chart-1 px-5 py-10 text-center text-primary-foreground shadow-xl sm:px-10 sm:py-14">
      <motion.div aria-hidden className="absolute -right-16 -top-16 -z-10 size-72 rounded-full bg-white/20 blur-3xl" animate={{ scale: [1, 1.15, 1] }} transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }} />
      <motion.div aria-hidden className="absolute -bottom-20 -left-10 -z-10 size-64 rounded-full bg-accent/25 blur-3xl" animate={{ scale: [1.1, 1, 1.1] }} transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }} />
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: "easeOut" }} className="mx-auto flex max-w-xl flex-col items-center gap-4">
        <BowoOrb size="lg" />
        <h1 className="text-balance text-3xl font-semibold sm:text-5xl">Meet BOWO AI</h1>
        <p className="text-balance font-serif text-lg text-primary-foreground/90 sm:text-xl">Your companion on the journey of purpose discovery.</p>

        <Composer variant="home" onSend={onStart} disabled={busy} placeholder="What is on your heart today?" />
        <p className="-mt-1 text-xs text-primary-foreground/75">Type, attach a picture or document, or tap the microphone to speak.</p>

        <div className="flex flex-wrap justify-center gap-2">
          {STARTERS.map((s, i) => (
            <motion.button
              key={s.short}
              type="button"
              disabled={busy}
              onClick={() => void onStart(s.full)}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 + i * 0.06, duration: 0.35, ease: "easeOut" }}
              whileHover={{ y: -2 }}
              className="cursor-pointer rounded-full bg-white/15 px-4 py-2 text-sm backdrop-blur hover:bg-white/25 disabled:opacity-60"
            >
              {s.short}
            </motion.button>
          ))}
        </div>

        <p className="flex items-start gap-2 text-left text-xs text-primary-foreground/80"><Info className="mt-0.5 size-3.5 shrink-0" /> BOWO AI can make mistakes. Please cross-check with the books, your lecturers and the Bible. It helps you reflect; it never declares your purpose.</p>
      </motion.div>
    </section>
  );
}
