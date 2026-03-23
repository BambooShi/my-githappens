import {
  render,
  screen,
  fireEvent,
  waitFor,
  within,
} from "@testing-library/react";
import { expect, test, vi, afterEach } from "vitest";
import { MantineProvider } from "@mantine/core";
import DocUpload from "../DocUpload";
import * as api from "../../../services/api";

vi.mock("../../../services/api", () => ({
  fetchPatients: vi.fn(),
  uploadFile: vi.fn(),
  uploadOcr: vi.fn(),
}));

afterEach(() => {
  vi.clearAllMocks();
});

test("initializes and fetches patients", async () => {
  api.fetchPatients.mockResolvedValue([{ value: "1", label: "Test" }]);
  render(
    <MantineProvider>
      <DocUpload />
    </MantineProvider>,
  );

  await waitFor(() => expect(api.fetchPatients).toHaveBeenCalled());
});

test("prevents upload without file type", async () => {
  api.fetchPatients.mockResolvedValue([]);
  render(
    <MantineProvider>
      <DocUpload />
    </MantineProvider>,
  );

  const input = document.querySelector('input[type="file"]');
  const file = new File(["test"], "test.png", { type: "image/png" });

  fireEvent.change(input, { target: { files: [file] } });

  const error = await screen.findByText(/File Type has not been selected yet/i);
  expect(error).toBeInTheDocument();
});
