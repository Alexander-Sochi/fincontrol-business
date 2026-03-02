import InstructionsButton from "@/components/Buttons/Instructions/Instructions";
import ProfileForm from "@/components/Forms/ProfileForm/ProfileForm";
import Heading from "@/components/Heading/Heading";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { BookMarkedIcon, MoveRightIcon } from "lucide-react";
import Link from "next/link";
import TariffTable from "./TariffTable/TariffTable";

export default function Profile() {
  return (
    <div className="space-y-10">
      {/* Личные данные */}
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex items-center justify-between">
          <Heading text="Личные данные" headingLvl={2} />
          <InstructionsButton />
        </div>

        <Card className="rounded-3xl bg-white p-6 shadow-sm">
          <ProfileForm />
        </Card>
      </div>

      {/* Тариф */}
      <div className="mx-auto max-w-4xl space-y-6">
        <Heading text="Тариф и оплата" headingLvl={2} />

        <Card className="rounded-3xl bg-white p-6 shadow-sm">
          <TariffTable />

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t pt-6">
            <Button className="h-12 rounded-2xl px-8 text-base">
              Поменять тариф
            </Button>

            <Link
              href="#"
              className="flex items-center gap-2 text-sm text-slate-500 hover:text-slate-700 transition"
            >
              <BookMarkedIcon size={18} />
              Помощь с сервисом
              <MoveRightIcon size={16} />
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}
