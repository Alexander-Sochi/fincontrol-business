import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { SelectSearch } from "./select-search";

describe("searchable select", () => {
  it("opens outside a clipping container, filters options and selects a value", async () => {
    const onValueChange = vi.fn();
    const { container } = render(
      <div style={{ overflow: "hidden", height: 40 }}>
        <SelectSearch
          placeholder="Счет"
          onValueChange={onValueChange}
          options={[
            { value: "one", label: "Расчетный счет" },
            { value: "two", label: "Касса" },
          ]}
        />
      </div>,
    );
    fireEvent.click(screen.getByRole("combobox"));
    const listbox = await screen.findByRole("listbox");
    expect(container.contains(listbox)).toBe(false);
    fireEvent.change(screen.getByPlaceholderText("Поиск..."), {
      target: { value: "кас" },
    });
    expect(
      screen.queryByRole("option", { name: "Расчетный счет" }),
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("option", { name: "Касса" }));
    expect(onValueChange).toHaveBeenCalledWith("two");
    await waitFor(() =>
      expect(screen.queryByRole("listbox")).not.toBeInTheDocument(),
    );
  });

  it("closes on Escape without changing the value", async () => {
    const onValueChange = vi.fn();
    render(
      <SelectSearch
        autoOpen
        options={[{ value: "one", label: "Счет" }]}
        onValueChange={onValueChange}
      />,
    );
    await screen.findByRole("listbox");
    fireEvent.keyDown(screen.getByPlaceholderText("Поиск..."), {
      key: "Escape",
    });
    await waitFor(() =>
      expect(screen.queryByRole("listbox")).not.toBeInTheDocument(),
    );
    expect(onValueChange).not.toHaveBeenCalled();
  });
});
