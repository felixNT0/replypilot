import { render, screen, act } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ToastProvider, useToast } from "./toast";

function Trigger() {
  const { toast } = useToast();
  return (
    <button onClick={() => toast.success("Saved!")}>fire</button>
  );
}

describe("ToastProvider", () => {
  it("renders a success toast", async () => {
    render(
      <ToastProvider>
        <Trigger />
      </ToastProvider>,
    );
    await act(async () => {
      screen.getByText("fire").click();
    });
    expect(await screen.findByText("Saved!")).toBeInTheDocument();
  });
});
