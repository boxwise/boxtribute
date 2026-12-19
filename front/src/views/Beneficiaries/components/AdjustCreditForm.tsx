import {
  Box,
  Button,
  Checkbox,
  Divider,
  FormControl,
  FormLabel,
  Heading,
  Input,
  Tag,
  TagLabel,
  Wrap,
  WrapItem,
} from "@chakra-ui/react";
import { zodResolver } from "@hookform/resolvers/zod";
import { NumberField } from "@boxtribute/shared-components";
import { useForm, useWatch } from "react-hook-form";
import {
  AdjustCreditFormSchema,
  IAdjustCreditFormData,
  IAdjustCreditFormInput,
  IGiveCreditRecipient,
  givesCredit,
} from "./adjustCreditFormUtils";
import { useTranslation } from "react-i18next";

interface IAdjustCreditFormProps {
  title: string;
  currencyName: string;
  /** Text for a non-editable field, or the families that are listed */
  families: string | IGiveCreditRecipient[];
  initialValues: IAdjustCreditFormInput;
  isLoading: boolean;
  /** Draws the box with the outline around the form */
  hasOutline?: boolean;
  onSubmit: (values: IAdjustCreditFormData) => void | Promise<void>;
}

const inputStyle = { border: "2px", borderColor: "black", borderRadius: 0 } as const;

function AdjustCreditForm({
  title,
  currencyName,
  families,
  initialValues,
  isLoading,
  hasOutline = true,
  onSubmit,
}: IAdjustCreditFormProps) {
  const { t } = useTranslation();
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<IAdjustCreditFormInput, unknown, IAdjustCreditFormData>({
    resolver: zodResolver(AdjustCreditFormSchema),
    defaultValues: initialValues,
  });
  const [creditPerFamily, creditPerAdult, creditPerChild] = useWatch({
    control,
    name: ["creditPerFamily", "creditPerAdult", "creditPerChild"],
  });

  return (
    <Box
      border={hasOutline ? "2px" : undefined}
      borderColor="black"
      borderRadius={0}
      p={hasOutline ? 6 : 0}
      w="100%"
    >
      <Heading fontWeight="bold" mb={4} as="h2" size="lg">
        {title}
      </Heading>
      <form
        onSubmit={(event) => {
          // The modal is rendered in a portal, but React events bubble to the form around the BalanceTab
          event.stopPropagation();
          void handleSubmit(onSubmit)(event);
        }}
        noValidate
      >
        <FormControl mb={4}>
          <FormLabel htmlFor="families">{t("families", "Families")}</FormLabel>
          {typeof families === "string" ? (
            <Input id="families" {...inputStyle} value={families} isReadOnly />
          ) : (
            <Box
              id="families"
              role="list"
              aria-label={t("families", "Families")}
              {...inputStyle}
              p={2}
              maxH="200px"
              overflowY="auto"
            >
              <Wrap>
                {families.map(({ id, label }) => (
                  <WrapItem key={id} role="listitem">
                    <Tag borderRadius="full" colorScheme="blue">
                      <TagLabel>{label}</TagLabel>
                    </Tag>
                  </WrapItem>
                ))}
              </Wrap>
            </Box>
          )}
        </FormControl>
        <Divider borderColor="black" mb={4} />
        <Box mb={4}>
          <NumberField
            id="creditPerFamily"
            fieldId="creditPerFamily"
            fieldLabel={t("giveCurrencyNamePerFamily", "Give {{currencyName}} per family", {
              currencyName,
            })}
            errors={errors}
            control={control}
          />
        </Box>
        <Checkbox mb={4} {...register("treatBeneficiaryWithoutDobAsAdult")}>
          {t(
            "treatBeneficiariesWithoutDateOfBirthThe",
            "Treat beneficiaries without date of birth the same as adults",
          )}
        </Checkbox>
        <Box mb={4}>
          <NumberField
            id="creditPerAdult"
            fieldId="creditPerAdult"
            fieldLabel={t("giveCurrencyNamePerAdult", "Give {{currencyName}} per adult", {
              currencyName,
            })}
            errors={errors}
            control={control}
          />
        </Box>
        <Box mb={4}>
          <NumberField
            id="creditPerChild"
            fieldId="creditPerChild"
            fieldLabel={t("giveCurrencyNamePerChild", "Give {{currencyName}} per child", {
              currencyName,
            })}
            errors={errors}
            control={control}
          />
        </Box>
        <Divider borderColor="black" mb={4} />
        <FormControl mb={6}>
          <FormLabel htmlFor="description">{t("description", "Description")}</FormLabel>
          <Input id="description" {...inputStyle} {...register("description")} />
        </FormControl>
        <Button
          type="submit"
          colorScheme="blue"
          borderRadius={0}
          isLoading={isLoading}
          isDisabled={!givesCredit({ creditPerFamily, creditPerAdult, creditPerChild })}
          w="full"
        >
          {t("save", "Save")}
        </Button>
      </form>
    </Box>
  );
}

export default AdjustCreditForm;
