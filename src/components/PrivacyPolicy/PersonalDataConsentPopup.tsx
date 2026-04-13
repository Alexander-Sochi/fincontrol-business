import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

type PersonalDataConsentPopupProps = {
  className?: string;
};

export default function PersonalDataConsentPopup({
  className,
}: PersonalDataConsentPopupProps) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          className={className ?? "text-base text-primary"}
        >
          Согласие на обработку персональных данных
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[80vh] max-w-[800px] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Согласие на обработку персональных данных</DialogTitle>
          <DialogDescription>
            Пожалуйста, ознакомьтесь с текстом согласия перед регистрацией
          </DialogDescription>
        </DialogHeader>
        <iframe
          src="/privacy-policy/personal-data-consent.html"
          className="mt-4 h-96 w-full"
          title="Personal Data Consent"
        />
      </DialogContent>
    </Dialog>
  );
}
