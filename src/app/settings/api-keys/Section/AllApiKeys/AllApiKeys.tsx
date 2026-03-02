"use client";

import Wildberries from "../Wildberries/Wildberries";
import Ozon from "../Ozon/Ozon";
import { motion, Variants } from "framer-motion";

const container: Variants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.15,
      delayChildren: 0.1,
    },
  },
};

const item: Variants = {
  hidden: {
    opacity: 0,
    y: 30,
    scale: 0.96,
  },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      type: "spring", // ✅ теперь ОК
      stiffness: 140,
      damping: 18,
    },
  },
};

const IntegrationDashboard = () => {
  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="visible"
      className="grid grid-cols-1 lg:grid-cols-2 gap-10"
    >
      <motion.div variants={item}>
        <Wildberries />
      </motion.div>

      <motion.div variants={item}>
        <Ozon />
      </motion.div>
    </motion.div>
  );
};

export default IntegrationDashboard;
