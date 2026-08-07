import Link from "next/link";
import { BookTextIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function InstructionsButton({ href }: { href?: string }) {
  const content = (
    <>
      <BookTextIcon
        fill="white"
        className="mr-2 text-slate-800 group-hover:text-primary"
      />
      <span>Инструкции</span>
    </>
  );

  if (href) {
    return (
      <Button
        asChild
        variant="default"
        className="app-minimalist-hide group h-10 rounded-3xl bg-slate-800 text-base"
      >
        <Link href={href}>{content}</Link>
      </Button>
    );
  }

  return (
    <Button
      variant="default"
      className="app-minimalist-hide group h-10 rounded-3xl bg-slate-800 text-base"
    >
      {content}
    </Button>
  );
}
