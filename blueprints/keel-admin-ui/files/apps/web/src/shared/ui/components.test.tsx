import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AppShell } from "./AppShell.tsx";
import { BulkActionBar } from "./BulkActionBar.tsx";
import { DataTable, type DataTableColumn } from "./DataTable.tsx";
import { Dialog } from "./Dialog.tsx";
import { EmptyState } from "./EmptyState.tsx";
import { Sidebar } from "./Sidebar.tsx";
import { StatusBadge } from "./StatusBadge.tsx";
import { ToastProvider, useToast } from "./Toast.tsx";

interface User {
  id: string;
  name: string;
}

const users: User[] = [
  { id: "u1", name: "Anna Neri" },
  { id: "u2", name: "Luca Bianchi" },
];
const columns: DataTableColumn<User>[] = [{ id: "name", header: "Nome", render: (user) => user.name }];
const noun = { one: "utente", many: "utenti" };

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("DataTable", () => {
  it("renders rows and selects all visible rows from the header", () => {
    const onSelectionChange = vi.fn();
    render(<DataTable ariaLabel="Utenti" columns={columns} rows={users} rowId={(user) => user.id} rowLabel={(user) => user.name} onSelectionChange={onSelectionChange} />);
    expect(screen.getByRole("table", { name: "Utenti" })).toBeTruthy();
    expect(screen.getByLabelText("Seleziona Luca Bianchi")).toBeTruthy();
    fireEvent.click(screen.getByLabelText("Seleziona tutti"));
    expect([...(onSelectionChange.mock.calls[0]?.[0] as Set<string>)]).toEqual(["u1", "u2"]);
  });

  it("shows the empty state instead of the table", () => {
    render(<DataTable ariaLabel="Utenti" columns={columns} rows={[]} rowId={(user) => user.id} empty={<EmptyState icon="users" title="Nessun utente" description="Invita il primo utente." />} />);
    expect(screen.queryByRole("table")).toBeNull();
    expect(screen.getByText("Nessun utente")).toBeTruthy();
  });

  it("replaces the toolbar with the bulk bar while rows are selected", () => {
    render(
      <DataTable
        ariaLabel="Utenti"
        columns={columns}
        rows={users}
        rowId={(user) => user.id}
        selection={new Set(["u1"])}
        onSelectionChange={() => undefined}
        tools={<span>Strumenti</span>}
        bulkActions={<BulkActionBar count={1} noun={noun} actions={[]} onClear={() => undefined} />}
      />,
    );
    expect(screen.queryByText("Strumenti")).toBeNull();
    expect(screen.getByRole("toolbar")).toBeTruthy();
  });
});

describe("BulkActionBar", () => {
  it("asks for confirmation inside the bar before deleting", () => {
    const onDelete = vi.fn();
    render(<BulkActionBar count={2} noun={noun} actions={[]} onClear={() => undefined} onDelete={onDelete} />);
    fireEvent.click(screen.getByRole("button", { name: /Elimina/ }));
    expect(onDelete).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Elimina 2 utenti" }));
    expect(onDelete).toHaveBeenCalledOnce();
  });
});

describe("Dialog", () => {
  it("names the confirmation and calls cancel and confirm", () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    render(<Dialog open title="Eliminare Anna Neri?" description="L'operazione non si può annullare." confirmLabel="Elimina utente" tone="danger" onConfirm={onConfirm} onCancel={onCancel} />);
    expect(screen.getByRole("dialog", { name: "Eliminare Anna Neri?" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Elimina utente" }));
    fireEvent.click(screen.getByRole("button", { name: "Annulla" }));
    expect(onConfirm).toHaveBeenCalledOnce();
    expect(onCancel).toHaveBeenCalledOnce();
  });
});

/** Shows a toast on click, to exercise the provider. */
function SaveButton() {
  const showToast = useToast();
  return (
    <button type="button" onClick={() => showToast({ tone: "success", message: "Utente salvato" })}>
      Salva utente
    </button>
  );
}

describe("Toast", () => {
  it("announces the outcome and closes itself", () => {
    vi.useFakeTimers();
    render(
      <ToastProvider>
        <SaveButton />
      </ToastProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Salva utente" }));
    expect(screen.getByRole("status").textContent).toContain("Utente salvato");
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(screen.queryByText("Utente salvato")).toBeNull();
  });
});

describe("AppShell and Sidebar", () => {
  it("marks the active page and renders the content panel", () => {
    render(
      <MemoryRouter>
        <AppShell
          topbar={<header>Topbar</header>}
          sidebar={<Sidebar ariaLabel="Navigazione" groups={[{ items: [{ icon: "house", label: "Panoramica", href: "/", active: true }, { icon: "users", label: "Utenti", href: "/utenti", count: 12 }] }]} />}
        >
          <StatusBadge tone="success">Attivo</StatusBadge>
        </AppShell>
      </MemoryRouter>,
    );
    expect(screen.getByRole("link", { name: "Panoramica" }).getAttribute("aria-current")).toBe("page");
    expect(screen.getByRole("main").textContent).toContain("Attivo");
  });
});
