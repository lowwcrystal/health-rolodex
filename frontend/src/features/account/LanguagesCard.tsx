import { ChatBubbleIcon } from "@radix-ui/react-icons";
import { Badge, Button, Flex, Text } from "@radix-ui/themes";
import { useState } from "react";
import { ApiError } from "@/api/client";
import { patientApi } from "@/api/patient";
import { ErrorCallout } from "@/components/ui/ErrorCallout";
import { LanguagePicker } from "@/components/ui/LanguagePicker";
import { SectionCard } from "@/components/ui/SectionCard";

/** users.preferred_languages, shown in order with the first one marked as primary; editable in place. */
export function LanguagesCard({ initial }: { initial: string[] | null }) {
  const [languages, setLanguages] = useState<string[]>(initial ?? []);
  const [editing, setEditing] = useState(false);
  const [primary, setPrimary] = useState<string | null>(null);
  const [others, setOthers] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<string | undefined>();
  const [saving, setSaving] = useState(false);

  const startEditing = () => {
    setPrimary(languages[0] ?? null);
    setOthers(languages.slice(1));
    setError(null);
    setFieldError(undefined);
    setEditing(true);
  };

  const save = () => {
    if (!primary) {
      setFieldError("Choose your primary language.");
      return;
    }
    setSaving(true);
    setError(null);
    patientApi
      .updateLanguages(primary, others)
      .then((res) => {
        setLanguages(res.preferred_languages);
        setEditing(false);
      })
      .catch((err) => setError(err instanceof ApiError ? err.message : "Couldn't save your languages."))
      .finally(() => setSaving(false));
  };

  return (
    <SectionCard
      title="Languages"
      icon={<ChatBubbleIcon />}
      actions={
        !editing && (
          <Button size="1" variant="soft" onClick={startEditing}>
            Edit
          </Button>
        )
      }
    >
      {editing ? (
        <Flex direction="column" gap="4">
          <ErrorCallout message={error} />
          <LanguagePicker
            idPrefix="account-language"
            primary={primary}
            others={others}
            onChange={(p, o) => {
              setPrimary(p);
              setOthers(o);
              setFieldError(undefined);
            }}
            error={fieldError}
          />
          <Flex gap="2" justify="end">
            <Button variant="soft" color="gray" onClick={() => setEditing(false)} disabled={saving}>
              Cancel
            </Button>
            <Button onClick={save} loading={saving}>
              Save
            </Button>
          </Flex>
        </Flex>
      ) : languages.length === 0 ? (
        <Text size="2" color="gray">
          No languages set yet.
        </Text>
      ) : (
        <Flex direction="column" gap="2">
          {languages.map((language, i) => (
            <Flex key={language} align="center" gap="2">
              <Text size="2" color="gray" style={{ width: 16 }}>
                {i + 1}.
              </Text>
              <Text size="2" weight={i === 0 ? "bold" : "regular"}>
                {language}
              </Text>
              {i === 0 && (
                <Badge size="1" variant="soft" color="indigo">
                  Primary
                </Badge>
              )}
            </Flex>
          ))}
          <Text size="1" color="gray" mt="1">
            Listed in the order you chose them.
          </Text>
        </Flex>
      )}
    </SectionCard>
  );
}
