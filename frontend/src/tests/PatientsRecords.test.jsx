import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MantineProvider } from "@mantine/core";

import PatientRecords from "../pages/nurse/PatientRecords/PatientRecords.jsx";
import { getScannedDocuments } from "../services/api.js";

vi.mock("../services/api.js", () => ({
  getScannedDocuments: vi.fn(),
}));

const mockDocuments = [
  {
    id: 1,
    patient_name: "Jane Doe",
    document_type: "prescription",
    created_at: "2026-04-01T10:00:00Z",
    captured_by_name: "Nurse Amy",
    ocr_data: {
      medication: "Amoxicillin 500mg",
      dosage: "Twice daily",
    },
  },
  {
    id: 2,
    patient_name: "John Smith",
    document_type: "medical_history",
    created_at: "2026-04-02T12:00:00Z",
    captured_by_name: "Nurse Bob",
    ocr_data: {
      allergies: "Penicillin",
      blood_pressure: "120/80",
    },
  },
];

function renderPage() {
  return render(
    <MantineProvider>
      <PatientRecords />
    </MantineProvider>,
  );
}

describe("PatientRecords", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getScannedDocuments.mockResolvedValue({ data: mockDocuments });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("loads and renders scanned records", async () => {
    renderPage();

    await waitFor(() => {
      expect(getScannedDocuments).toHaveBeenCalledTimes(1);
    });

    expect(await screen.findByText("Jane Doe")).toBeInTheDocument();
    expect(screen.getByText("John Smith")).toBeInTheDocument();
    expect(screen.getByText("PRESCRIPTION")).toBeInTheDocument();
    expect(screen.getByText("MEDICAL HISTORY")).toBeInTheDocument();
    expect(screen.getByText("Nurse Amy")).toBeInTheDocument();
  });

  it("filters records by patient name search", async () => {
    const user = userEvent.setup();
    renderPage();

    await screen.findByText("Jane Doe");

    await user.type(
      screen.getByPlaceholderText(/search by patient name/i),
      "john",
    );

    expect(screen.queryByText("Jane Doe")).not.toBeInTheDocument();
    expect(screen.getByText("John Smith")).toBeInTheDocument();
  });

  it("filters records by selected document type", async () => {
    const user = userEvent.setup();
    renderPage();

    await screen.findByText("Jane Doe");

    await user.click(screen.getByPlaceholderText(/filter by document type/i));
    await user.click(await screen.findByText("Prescription"));

    expect(screen.getByText("Jane Doe")).toBeInTheDocument();
    expect(screen.queryByText("John Smith")).not.toBeInTheDocument();
  });

  it("opens modal and displays OCR result details", async () => {
    const user = userEvent.setup();
    renderPage();

    await screen.findByText("Jane Doe");

    await user.click(
      screen.getAllByRole("button", { name: /view result/i })[0],
    );

    expect(await screen.findByText(/ocr result details/i)).toBeInTheDocument();
    const dialog = screen.getByRole("dialog");

    expect(within(dialog).getByText("Jane Doe")).toBeInTheDocument();
    expect(within(dialog).getByText("medication")).toBeInTheDocument();
    expect(within(dialog).getByText("Amoxicillin 500mg")).toBeInTheDocument();
    expect(within(dialog).getByText(/captured on/i)).toBeInTheDocument();
    expect(within(dialog).getByText(/nurse amy/i)).toBeInTheDocument();
  });
});
