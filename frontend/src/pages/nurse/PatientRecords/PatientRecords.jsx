import React, { useEffect, useState, useMemo } from "react";
import {
  Table,
  LoadingOverlay,
  Center,
  Loader,
  TextInput,
  Select,
  Paper,
  Title,
  Group,
  rem,
  Badge,
  Button,
  Modal,
  Box,
  Text,
  Stack,
  useMantineTheme,
} from "@mantine/core";
import { IconSearch, IconFilter, IconChevronDown } from "@tabler/icons-react";
import { getScannedDocuments } from "../../../services/api.js";

export default function PatientRecords() {
  const theme = useMantineTheme();
  const [documents, setDocuments] = useState([]);
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState(null);
  const [selectedDoc, setSelectedDoc] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadDocs();
  }, []);

  const loadDocs = async () => {
    setLoading(true);
    try {
      const response = await getScannedDocuments();
      setDocuments(response.data);
    } catch (err) {
      console.error("Error loading records", err);
    } finally {
      setLoading(false);
    }
  };

  const filteredDocs = useMemo(() => {
    return documents.filter((doc) => {
      const matchesSearch = doc.patient_name
        .toLowerCase()
        .includes(search.toLowerCase());
      const matchesType = filterType ? doc.document_type === filterType : true;
      return matchesSearch && matchesType;
    });
  }, [documents, search, filterType]);

  return (
    <Paper
      p="md"
      radius="md"
      withBorder
      style={{ position: "relative", minHeight: rem(400) }}
    >
      <LoadingOverlay
        visible={loading}
        overlayProps={{ blur: 2 }} 
        loaderProps={{ size: "lg", color: "blue", variant: "bars" }}
      />

      <Title order={2} mb="lg">
        Medical Records Archive
      </Title>

      <Group mb="xl" grow>
        <TextInput
          placeholder="Search by patient name..."
          size="md"
          radius="xl"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          icon={<IconSearch size="1.1rem" color={theme.colors.blue[6]} />} 
          styles={(theme) => ({
            input: {
              "&:focusWithin": {
                borderColor: theme.colors.blue[6],
              },
            },
          })}
        />

        <Select
          placeholder="Filter by Document Type"
          size="md"
          radius="xl"
          clearable
          value={filterType}
          onChange={setFilterType}
          rightSection={<IconChevronDown size="1.1rem" />} 
          icon={<IconFilter size="1.1rem" color={theme.colors.blue[6]} />}
          data={[
            { value: "id", label: "Government ID" },
            { value: "prescription", label: "Prescription" },
            { value: "medical_history", label: "Medical History" },
          ]}
          styles={(theme) => ({
            input: {
              "&:focusWithin": {
                borderColor: theme.colors.blue[6],
              },
            },
            dropdown: {
              borderRadius: theme.radius.md,
            },
          })}
        />
      </Group>

      <Box sx={{ overflowX: "auto" }}>
        <Table
          highlightOnHover
          verticalSpacing="md"
          sx={(theme) => ({
            "tbody tr td": { verticalAlign: "middle" },
          })}
        >
          <thead>
            <tr>
              <th>Patient Name</th>
              <th>Document Type</th>
              <th>Date Captured</th>
              <th>Captured By</th>
              <th style={{ textAlign: "center", width: rem(140) }}>Action</th>
            </tr>
          </thead>
          <tbody>
            {filteredDocs.map((doc) => (
              <tr key={doc.id}>
                <td>
                  <Text fw={600} size="sm">
                    {doc.patient_name}
                  </Text>
                </td>
                <td>
                  <Badge
                    color="blue"
                    variant="light"
                    radius="xl"
                    sx={{
                      width: "fit-content", 
                      minWidth: "unset", 
                      padding: "0 12px", 
                    }}
                  >
                    {doc.document_type.replace("_", " ").toUpperCase()}
                  </Badge>
                </td>
                <td>
                  <Text size="sm">
                    {new Date(doc.created_at).toLocaleDateString()}
                  </Text>
                </td>
                <td>
                  <Text size="sm">{doc.captured_by_name}</Text>
                </td>
                <td style={{ textAlign: "center" }}>
                  <Button
                    size="xs"
                    variant="light"
                    radius="xl"
                    px="md" 
                    onClick={() => setSelectedDoc(doc)}
                  >
                    View Result
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      </Box>

      <Modal
        opened={!!selectedDoc}
        onClose={() => setSelectedDoc(null)}
        title={
          <Text fw={700} size="lg">
            OCR Result Details
          </Text>
        }
        size="lg"
        radius="md"
      >
        {selectedDoc && (
          <Stack spacing="xl">
            <Group position="apart" align="flex-end">
              <Stack spacing={2}>
                {" "}
                <Text size="xs" c="dimmed" tt="uppercase" fw={700} ls={0.5}>
                  Patient Name
                </Text>
                <Text fw={700} size="xl" style={{ lineHeight: 1 }}>
                  {selectedDoc.patient_name}
                </Text>
              </Stack>

              <Badge size="xl" variant="filled" radius="sm" color="blue">
                {selectedDoc.document_type.replace("_", " ").toUpperCase()}
              </Badge>
            </Group>

            <div
              style={{
                maxHeight: "60vh",
                overflowY: "auto",
                paddingRight: "8px",
              }}
            >
              {Object.entries(selectedDoc.ocr_data).map(([key, value]) => {
                if (!value || value.toString().trim() === "") return null;

                return (
                  <div key={key} style={{ marginBottom: "20px" }}>
                    <Text size="xs" fw={700} c="blue.7" mb={4} tt="uppercase">
                      {key.replaceAll("_", " ")}
                    </Text>

                    <Paper
                      withBorder
                      p="sm"
                      bg="gray.0"
                      sx={(theme) => ({
                        borderLeft: `4px solid ${theme.colors.blue[5]}`,
                        fontSize: "15px",
                        lineHeight: 1.6,
                      })}
                    >
                      <Text style={{ whiteSpace: "pre-wrap" }}>
                        {typeof value === "object"
                          ? JSON.stringify(value, null, 2)
                          : value}
                      </Text>
                    </Paper>
                  </div>
                );
              })}
            </div>

            <Text size="xs" c="dimmed" align="center" mt="md">
              Captured on {new Date(selectedDoc.created_at).toLocaleString()} by{" "}
              {selectedDoc.captured_by_name}
            </Text>
          </Stack>
        )}
      </Modal>
    </Paper>
  );
}
