"use client";

import { notFound } from 'next/navigation';
export default function ApiKeys() {
  
   notFound();

  // return (
  //   <div className="pt-14 space-y-16">
  //     {/* ===== Заголовок страницы ===== */}
  //     <motion.div
  //       initial={{ opacity: 0, y: -12 }}
  //       animate={{ opacity: 1, y: 0 }}
  //       transition={{ duration: 0.4 }}
  //       className="flex justify-center"
  //     >
  //       <Card className="w-full max-w-4xl rounded-3xl bg-gradient-to-br from-white to-gray-50 px-12 py-10 text-center shadow-sm border">
  //         <Heading text="🔐 Доступы к маркетплейсам" headingLvl={2} />
  //         <p className="mt-4 text-sm md:text-base text-muted-foreground">
  //           Управление API-ключами и токенами для интеграций с Wildberries и Ozon
  //         </p>
  //       </Card>
  //     </motion.div>

  //     {/* ===== Контент ===== */}
  //     <motion.div
  //       initial={{ opacity: 0, y: 12 }}
  //       animate={{ opacity: 1, y: 0 }}
  //       transition={{ duration: 0.4, delay: 0.1 }}
  //       className="space-y-14"
  //     >
  //       <AllApiKeys />
  //     </motion.div>
  //   </div>
  // );
}

