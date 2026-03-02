"use client";

import { Button } from "@/components/ui/button";
import { Trash, Plus, Save } from "lucide-react";

type Field<T extends string> = {
  key: T;
  label: string;
  value: string;
  placeholder?: string;
  readOnly?: boolean;
};

interface Props<T extends string> {
  id: string;
  cardTitle: string;
  fields: Field<T>[];
  onChange: (id: string, field: T, value: string) => void;
  onDelete?: (id: string) => void;
  onAdd?: () => void;
  onSave?: () => void;
  isChanged?: boolean;
  disableAdd?: boolean;
}

export function ApiKeyCard<T extends string>({
  id,
  cardTitle,
  fields,
  onChange,
  onDelete,
  onAdd,
  onSave,
  isChanged,
  disableAdd,
}: Props<T>) {
  return (
    <div
      className="
        group
        relative
        mx-auto
        w-full
        max-w-xl
        rounded-3xl
        border
        border-white/20
        bg-white/70
        backdrop-blur-xl
        p-6
        shadow-[0_10px_40px_-15px_rgba(0,0,0,0.25)]
        transition-all
        duration-300
        ease-out
        hover:-translate-y-1
        hover:scale-[1.015]
        hover:shadow-[0_20px_60px_-20px_rgba(37,99,235,0.35)]
      "
    >
      {/* Blue glow */}
      <div
        className="
          pointer-events-none
          absolute
          inset-0
          rounded-3xl
          opacity-0
          transition-opacity
          duration-300
          group-hover:opacity-100
          bg-gradient-to-br
          from-blue-600/15
          via-transparent
          to-blue-500/10
        "
      />

      {/* Header */}
      <div className="relative z-10 flex items-center justify-between">
        <h3 className="text-lg font-semibold tracking-tight">
          {cardTitle}
        </h3>

        <div className="flex gap-2">
          {onAdd && (
            <Button
              variant="outline"
              size="icon"
              onClick={onAdd}
              disabled={disableAdd}
              className="backdrop-blur-md"
            >
              <Plus className="h-4 w-4" />
            </Button>
          )}

          {onSave && (
            <Button
              size="icon"
              onClick={onSave}
              disabled={!isChanged}
              className="
                bg-blue-600
                hover:bg-blue-700
                transition
                disabled:opacity-40
              "
            >
              <Save className="h-4 w-4" />
            </Button>
          )}

          {onDelete && (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => onDelete(id)}
              className="hover:bg-red-50"
            >
              <Trash className="h-5 w-5 text-red-500" />
            </Button>
          )}
        </div>
      </div>

      {/* Fields */}
      <div className="relative z-10 mt-6 space-y-4">
        {fields.map((field) => (
          <div key={field.key}>
            <label className="mb-1 block text-sm text-muted-foreground">
              {field.label}
            </label>

            {field.readOnly ? (
              <div
                className="
                  rounded-xl
                  border
                  border-white/30
                  bg-white/50
                  backdrop-blur
                  px-4
                  py-2
                  text-sm
                  text-muted-foreground
                "
              >
                {field.value || "—"}
              </div>
            ) : (
              <input
                className="
                  w-full
                  rounded-xl
                  border
                  border-white/30
                  bg-white/60
                  backdrop-blur
                  px-4
                  py-2
                  text-sm
                  outline-none
                  transition
                  focus:border-blue-500
                  focus:ring-2
                  focus:ring-blue-500/30
                "
                value={field.value}
                placeholder={field.placeholder}
                onChange={(e) =>
                  onChange(id, field.key, e.target.value)
                }
              />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
