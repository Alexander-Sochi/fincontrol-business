"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Check, X } from "lucide-react";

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

  const startEdit = useCallback(() => {
    setDraft(value);
    setIsEditing(true);
  }, [value]);

  const cancel = useCallback(() => {
    setDraft(value);
    setIsEditing(false);
    onCancel?.();
  }, [onCancel, value]);

  const submit = useCallback(() => {
    const trimmed = draft.trim();
    if (trimmed !== value) {
      onSave(trimmed);
    }
    setIsEditing(false);
  }, [draft, onSave, value]);

  useEffect(() => {
    if (!isEditing || !autoSaveOnBlur) {
      return;
    }

    const handleClickOutside = (event: MouseEvent) => {
      if (
        wrapperRef.current &&
        !wrapperRef.current.contains(event.target as Node)
      ) {
        submit();
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [autoSaveOnBlur, isEditing, submit]);

  useEffect(() => {
    return () => {
      if (longPressRef.current) {
        clearTimeout(longPressRef.current);
      }
    };
  }, []);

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
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              submit();
            }
            if (event.key === "Escape") {
              cancel();
            }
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
      className={`relative h-full w-full cursor-pointer ${
        truncate ? "max-w-[200px] truncate" : ""
      }`}
      onDoubleClick={startEdit}
      onTouchStart={() => {
        longPressRef.current = setTimeout(startEdit, 500);
      }}
      onTouchEnd={() => {
        if (longPressRef.current) {
          clearTimeout(longPressRef.current);
          longPressRef.current = null;
        }
      }}
      onTouchCancel={() => {
        if (longPressRef.current) {
          clearTimeout(longPressRef.current);
          longPressRef.current = null;
        }
      }}
    >
      {value || "—"}
    </div>
  );
}
