"use client";

import { PlusIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Card } from "@/components/ui/card";
import NewUserForm from "@/components/Forms/NewUser/NewUserForm";
import { useState } from "react";

export default function AddNewUserBtn() {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          className="h-14 w-52 rounded-3xl border border-black bg-transparent hover:bg-primary-foreground"
        >
          <PlusIcon className="mr-2" /> Добавить сотрудника
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Добавить сотрудника</DialogTitle>
          <DialogDescription>Заполните данные сотрудника</DialogDescription>
        </DialogHeader>
        <Card className="mt-3 rounded-3xl bg-white p-4">
          <NewUserForm setDialogOpen={setOpen} />
        </Card>
      </DialogContent>
    </Dialog>
  );
}
