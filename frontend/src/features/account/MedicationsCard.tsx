import { PlusIcon } from "@radix-ui/react-icons";
import { Button, Flex, Spinner, Table, Text } from "@radix-ui/themes";
import { useEffect, useState } from "react";
import { ApiError } from "@/api/client";
import { patientApi } from "@/api/patient";
import { useOptions } from "@/api/useOptions";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorCallout } from "@/components/ui/ErrorCallout";
import { FormDialog } from "@/components/ui/FormDialog";
import { FormField } from "@/components/ui/FormField";
import { OptionSelect } from "@/components/ui/OptionSelect";
import { SectionCard } from "@/components/ui/SectionCard";
import { formatDate, providerOptionLabel, todayISO } from "@/components/ui/format";
import { MAX_LEN_DOSAGE, MAX_LEN_DRUG_NAME, type Medication } from "@/types/schema";

function PillIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 15 15" fill="none" aria-hidden="true">
      <rect x="1.5" y="5" width="12" height="5" rx="2.5" stroke="currentColor" />
      <path d="M7.5 5v5" stroke="currentColor" />
    </svg>
  );
}

function AddMedicationDialog({ onAdded }: { onAdded: (list: Medication[]) => void }) {
  const options = useOptions();
  const [drugName, setDrugName] = useState("");
  const [dosage, setDosage] = useState("");
  const [startDate, setStartDate] = useState("");
  const [providerId, setProviderId] = useState<string | null>(null);
  const dateError = startDate && startDate > todayISO() ? "Start date can't be in the future." : undefined;

  return (
    <FormDialog
      title="Add a medication"
      description="Add a medication a doctor prescribed for you."
      trigger={
        <Button size="1" variant="soft">
          <PlusIcon /> Add medication
        </Button>
      }
      submitLabel="Add medication"
      onOpen={() => {
        setDrugName("");
        setDosage("");
        setStartDate(todayISO());
        setProviderId(null);
      }}
      canSubmit={Boolean(drugName.trim() && dosage.trim() && startDate && providerId) && !dateError}
      onSubmit={async () => {
        const list = await patientApi.addMedication({
          drug_name: drugName.trim(),
          dosage: dosage.trim(),
          start_date: startDate,
          provider_id: Number(providerId),
        });
        onAdded(list);
      }}
    >
      <FormField id="drug_name" label="Medication name" required maxLength={MAX_LEN_DRUG_NAME}
        placeholder="e.g. Lisinopril" value={drugName} onChange={setDrugName} />
      <FormField id="dosage" label="Dosage" required maxLength={MAX_LEN_DOSAGE}
        placeholder="e.g. 10 mg daily" value={dosage} onChange={setDosage} />
      <FormField id="start_date" label="Start date" type="date" required max={todayISO()}
        value={startDate} onChange={setStartDate} error={dateError} />
      <OptionSelect id="med_provider" label="Prescribed by" placeholder={options ? "Select a doctor…" : "Loading…"}
        value={providerId}
        options={(options?.providers ?? []).map((p) => ({ value: String(p.provider_id), label: providerOptionLabel(p) }))}
        onChange={setProviderId} />
    </FormDialog>
  );
}

/** "My medications": the medication typed table for the logged-in patient, ordered by start date. */
export function MedicationsCard() {
  const [medications, setMedications] = useState<Medication[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    patientApi
      .medications()
      .then(setMedications)
      .catch((err) => setError(err instanceof ApiError ? err.message : "Couldn't load your medications."));
  }, []);

  return (
    <SectionCard
      title="My medications"
      icon={<PillIcon />}
      count={medications?.length}
      actions={medications && <AddMedicationDialog onAdded={setMedications} />}
    >
      {error ? (
        <ErrorCallout message={error} />
      ) : !medications ? (
        <Flex justify="center" py="4">
          <Spinner />
        </Flex>
      ) : medications.length === 0 ? (
        <EmptyState message="No medications yet. Add one a doctor prescribed for you." />
      ) : (
        <Table.Root variant="surface" size="1">
          <Table.Header>
            <Table.Row>
              <Table.ColumnHeaderCell>Medication</Table.ColumnHeaderCell>
              <Table.ColumnHeaderCell>Dosage</Table.ColumnHeaderCell>
              <Table.ColumnHeaderCell>Started</Table.ColumnHeaderCell>
              <Table.ColumnHeaderCell>Prescribed by</Table.ColumnHeaderCell>
              <Table.ColumnHeaderCell>Speciality</Table.ColumnHeaderCell>
            </Table.Row>
          </Table.Header>
          <Table.Body>
            {medications.map((m) => (
              <Table.Row key={m.drug_name}>
                <Table.RowHeaderCell>
                  <Text weight="medium">{m.drug_name}</Text>
                </Table.RowHeaderCell>
                <Table.Cell>{m.dosage ?? "—"}</Table.Cell>
                <Table.Cell>{formatDate(m.start_date)}</Table.Cell>
                <Table.Cell>{m.provider_name ?? "—"}</Table.Cell>
                <Table.Cell>
                  <Text color="gray">{m.specialities ?? "—"}</Text>
                </Table.Cell>
              </Table.Row>
            ))}
          </Table.Body>
        </Table.Root>
      )}
    </SectionCard>
  );
}
