/**
 * Alt-orta bildirimler. Sade solma — zıplama/ölçek yok.
 */
import { AnimatePresence, motion } from "framer-motion";
import { useUiStore } from "../store/ui";
import { cx } from "../lib/utils";

export function Toasts() {
  const toasts = useUiStore((s) => s.toasts);
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-28 z-50 flex flex-col items-center gap-2 px-4">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            className={cx(
              "max-w-md rounded-full border border-line bg-elev/95 px-4 py-2 text-[13px] font-medium shadow-xl shadow-black/25 backdrop-blur",
              t.tone === "error" ? "text-red-400" : "text-fog"
            )}
          >
            {t.message}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
