"use client";

import type { ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { usePathname } from "next/navigation";

interface PageTransitionProps {
  children: ReactNode;
}

export default function PageTransition({ children }: PageTransitionProps) {
  const pathname = usePathname();
  const shouldReduceMotion = useReducedMotion();

  // Keep the initial DOM and styles identical on the server and client.
  // The media preference is only available in the browser.
  const pageMotion = {
    initial: {
      opacity: 0,
      y: 14,
    },
    animate: {
      opacity: 1,
      y: 0,
    },
  };

  return (
    <div className="relative isolate overflow-x-clip">
      <motion.div
        key={pathname}
        initial={pageMotion.initial}
        animate={pageMotion.animate}
        transition={
          shouldReduceMotion
            ? { duration: 0.12 }
            : {
                opacity: { duration: 0.22, ease: "easeOut" },
                y: {
                  type: "spring",
                  stiffness: 200,
                  damping: 26,
                  mass: 0.8,
                },
              }
        }
        className="relative w-full origin-top will-change-transform motion-reduce:!transform-none motion-reduce:!opacity-100"
      >
        <>
          <motion.div
            aria-hidden="true"
            className="from-white/72 via-sky-100/18 pointer-events-none absolute inset-x-0 top-0 z-10 h-20 bg-gradient-to-b to-transparent opacity-0 blur-xl motion-reduce:hidden"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: [0, 0.55, 0], y: [-10, 4, 24] }}
            transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
          />

          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-px bg-gradient-to-r from-transparent via-sky-300/70 to-transparent motion-reduce:hidden"
            initial={{ opacity: 0, scaleX: 0.72 }}
            animate={{ opacity: 1, scaleX: 1 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          />
        </>

        {children}
      </motion.div>
    </div>
  );
}
