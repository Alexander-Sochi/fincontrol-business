"use client";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Check, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

interface InlineEditableCellProps {
  value?: string;
  placeholder: string;
  onSave: (value: string) => void;
  onCancel?: () => void;
  truncate?: boolean;
  autoSaveOnBlur?: boolean;
}

export function InlineEditableCell({
  value = "",
  placeholder,
  onSave,
  onCancel,
  truncate,
  autoSaveOnBlur = true,
}: InlineEditableCellProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const longPressRef = useRef<NodeJS.Timeout | null>(null);

  const startEdit = () => {
    setDraft(value);
    setIsEditing(true);
  };

  const cancel = () => {
    setDraft(value);
    setIsEditing(false);
    onCancel?.();
  };

  const submit = () => {
    const trimmed = draft.trim();
    if (trimmed !== value) {
      onSave(trimmed);
    }
    setIsEditing(false);
  };

  // 👉 клик вне — как в ApiKeyForm
  useEffect(() => {
    if (!isEditing || !autoSaveOnBlur) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (
        wrapperRef.current &&
        !wrapperRef.current.contains(e.target as Node)
      ) {
        submit();
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isEditing, draft]);

  if (isEditing) {
    return (
      <div
        ref={wrapperRef}
        className="absolute inset-0 flex items-center gap-2 px-2"
      >
        <Input
          autoFocus
          value={draft}
          placeholder={placeholder}
          className="h-10 rounded-2xl bg-gray-100 text-base"
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") submit();
            if (e.key === "Escape") cancel();
          }}
        />

        <Button size="icon" variant="ghost" onClick={submit}>
          <Check className="h-4 w-4" />
        </Button>
        <Button size="icon" variant="ghost" onClick={cancel}>
          <X className="h-4 w-4" />
        </Button>
      </div>
    );
  }

  return (
    <div
      className={`relative w-full h-full cursor-pointer ${
        truncate ? "max-w-[200px] truncate" : ""
      }`}
      onDoubleClick={startEdit}
      onTouchStart={() =>
        (longPressRef.current = setTimeout(startEdit, 500))
      }
      onTouchEnd={() => longPressRef.current && clearTimeout(longPressRef.current)}
    >
      {value || "—"}
    </div>
  );
}
