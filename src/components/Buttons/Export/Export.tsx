import { Button } from "@/components/ui/button";
import { FileUpIcon } from "lucide-react";

export default function ExportBtn() {
  return (
    <Button
      variant="default"
      className="group h-12 max-h-full rounded-3xl bg-slate-800 text-base"
    >
      <FileUpIcon
        fill="white"
        className="mr-2 text-slate-800 group-hover:text-primary"
      />
      <span>Экспорт</span>
    </Button>
  );
}
