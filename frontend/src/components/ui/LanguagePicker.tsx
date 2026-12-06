import { Badge, Checkbox, Flex, Grid, Text } from "@radix-ui/themes";
import { LANGUAGES, MAX_LANGUAGES } from "@/types/schema";
import { OptionSelect } from "./OptionSelect";

interface Props {
  idPrefix: string;
  primary: string | null;
  /** In the order the user checked them. */
  others: string[];
  onChange: (primary: string | null, others: string[]) => void;
  error?: string;
}

const MAX_OTHERS = MAX_LANGUAGES - 1;
const ORDINALS = ["2nd", "3rd"];

/**
 * users.preferred_languages picker: a required primary language plus up to 2 others (3 in total).
 * The saved order is the order picked: primary first, then the others in the order they were checked.
 */
export function LanguagePicker({ idPrefix, primary, others, onChange, error }: Props) {
  const full = others.length >= MAX_OTHERS;

  const onPrimary = (value: string | null) => onChange(value, others.filter((l) => l !== value));

  const toggle = (language: string, checked: boolean) => {
    if (checked) {
      if (!others.includes(language) && !full) onChange(primary, [...others, language]);
    } else {
      onChange(primary, others.filter((l) => l !== language));
    }
  };

  return (
    <Flex direction="column" gap="3">
      <Flex direction="column" gap="1">
        <OptionSelect
          id={`${idPrefix}-primary`}
          label="Primary language"
          placeholder="Choose a language"
          value={primary}
          options={LANGUAGES.map((l) => ({ value: l, label: l }))}
          onChange={onPrimary}
        />
        {error && (
          <Text size="1" color="red">
            {error}
          </Text>
        )}
      </Flex>

      <Flex direction="column" gap="2">
        <Flex justify="between" align="baseline" gap="2" wrap="wrap">
          <Text size="2" weight="medium">
            Other languages{" "}
            <Text color="gray" weight="regular">
              (optional)
            </Text>
          </Text>
          <Text size="1" color="gray">
            {full ? `You can pick up to ${MAX_LANGUAGES} languages in total.` : `Pick up to ${MAX_OTHERS - others.length} more.`}
          </Text>
        </Flex>
        <Grid columns={{ initial: "2", sm: "3" }} gap="2">
          {LANGUAGES.filter((l) => l !== primary).map((language) => {
            const position = others.indexOf(language);
            const checked = position !== -1;
            const disabled = !checked && full;
            return (
              <Text as="label" size="2" key={language} color={disabled ? "gray" : undefined}>
                <Flex gap="2" align="center">
                  <Checkbox
                    checked={checked}
                    disabled={disabled}
                    onCheckedChange={(v) => toggle(language, v === true)}
                  />
                  {language}
                  {checked && (
                    <Badge size="1" variant="soft">
                      {ORDINALS[position]}
                    </Badge>
                  )}
                </Flex>
              </Text>
            );
          })}
        </Grid>
      </Flex>
    </Flex>
  );
}
