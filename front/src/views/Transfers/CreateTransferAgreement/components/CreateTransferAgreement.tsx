import { Box, Button, FormLabel, Heading, Input, List, ListItem, Stack } from "@chakra-ui/react";
import { useEffect, useState } from "react";
import { useAtomValue } from "jotai";
import { SubmitHandler, useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import SelectField, { IDropdownOption } from "components/Form/SelectField";
import DateField from "components/Form/DateField";
import { addDays } from "date-fns";
import { selectedBaseIdAtom } from "stores/globalPreferenceStore";
import { useTranslation } from "react-i18next";
import i18next from "@boxtribute/shared-components/utils/i18n";

export interface IBaseData {
  id: string;
  name: string;
}

export interface IBasesForOrganisationData {
  id: string;
  name: string;
  bases: IBaseData[];
}

const singleSelectOptionShape = {
  label: z.string(),
  value: z.string(),
};

export const TransferAgreementFormDataSchema = z
  .object({
    currentOrganisationSelectedBases: z.preprocess(
      (val) => val ?? [],
      z.object(singleSelectOptionShape).array().min(1, "Please select at least one base"),
    ),
    partnerOrganisation: z.object(singleSelectOptionShape, {
      error: (iss) =>
        iss.input === undefined
          ? i18next.t("pleaseSelectAPartnerOrganisation", "Please select a partner organisation")
          : i18next.t("invalidInput", "Invalid input."),
    }),
    partnerOrganisationSelectedBases: z.object(singleSelectOptionShape).array().optional(),
    validFrom: z
      .date({
        error: (issue) =>
          issue.input === undefined
            ? i18next.t("pleaseEnterAValidDate", "Please enter a valid date")
            : i18next.t("pleaseEnterAValidDate", "Please enter a valid date"),
      })
      .optional()
      .transform((value) => value?.toISOString().substring(0, 10)),
    validUntil: z
      .date({
        error: (issue) =>
          issue.input === undefined
            ? i18next.t("pleaseEnterAValidDate", "Please enter a valid date")
            : i18next.t("pleaseEnterAValidDate", "Please enter a valid date"),
      })
      .optional()
      .transform((value) => value?.toISOString().substring(0, 10)),
    comment: z.string().optional(),
  })
  .refine(
    (data) => {
      if (typeof data.validFrom !== "undefined" && typeof data.validUntil !== "undefined") {
        const dateDiff = new Date(data.validUntil).getTime() - new Date(data.validFrom).getTime();
        return dateDiff > 0;
      }
      return true;
    },
    {
      path: ["validUntil"], // path of error
      error: "Please enter a greater date for the valid until",
    },
  );

export type ITransferAgreementFormData = z.infer<typeof TransferAgreementFormDataSchema>;

export interface ICreateTranferAgreementProps {
  currentOrganisation: IBasesForOrganisationData;
  partnerOrganisationsWithTheirBasesData: IBasesForOrganisationData[];
  onSubmitCreateTransferAgreementForm: (
    transferAgreementFormValues: ITransferAgreementFormData,
  ) => void;
}

function CreateTransferAgreement({
  currentOrganisation,
  partnerOrganisationsWithTheirBasesData,
  onSubmitCreateTransferAgreementForm,
}: ICreateTranferAgreementProps) {
  const { t } = useTranslation();
  const sourceBasesForDropdownGroups: Array<IDropdownOption> | undefined =
    currentOrganisation?.bases.map((base) => ({
      label: base.name,
      value: base.id,
    }));

  const partnerOrganisationsForDropdownGroups: Array<IDropdownOption> | undefined =
    partnerOrganisationsWithTheirBasesData?.map((organisation) => ({
      label: organisation.name,
      value: organisation.id,
    }));

  const onSubmit: SubmitHandler<ITransferAgreementFormData> = (data) => {
    onSubmitCreateTransferAgreementForm(data);
  };

  const {
    handleSubmit,
    control,
    register,
    resetField,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(TransferAgreementFormDataSchema),
  });

  const navigate = useNavigate();
  const baseId = useAtomValue(selectedBaseIdAtom);
  const [basesOptionsForPartnerOrg, setBasesOptionsForPartnerOrg] = useState<IDropdownOption[]>([]);
  const [validUntilMinDate, setValidUntilMinDate] = useState("");
  const partnerOrganisation = watch("partnerOrganisation");
  const validFrom = watch("validFrom");

  useEffect(() => {
    if (partnerOrganisation != null) {
      const partnerBasesDataForCurrentOrganisation = partnerOrganisationsWithTheirBasesData.find(
        (organisation) => organisation.id === partnerOrganisation.value,
      );

      setBasesOptionsForPartnerOrg(
        () =>
          partnerBasesDataForCurrentOrganisation?.bases?.map((base) => ({
            label: base.name,
            value: base.id,
          })) || [],
      );

      resetField("partnerOrganisationSelectedBases");
      // Put a default value for partnerOrganisationSelectedBases when there's only one option
      if (partnerBasesDataForCurrentOrganisation?.bases.length === 1) {
        setValue("partnerOrganisationSelectedBases", [
          {
            label: partnerBasesDataForCurrentOrganisation?.bases[0].name,
            value: partnerBasesDataForCurrentOrganisation?.bases[0].id,
          },
        ]);
      }
    }
    if (currentOrganisation?.bases.length === 1) {
      setValue("currentOrganisationSelectedBases", [
        {
          label: currentOrganisation?.bases[0].name,
          value: currentOrganisation?.bases[0].id,
        },
      ]);
    }

    if (validFrom) {
      setValidUntilMinDate(
        // Add one day to valid from date and make it the minimum valid until date
        addDays(new Date(validFrom), 1).toJSON().split("T")[0],
      );
    } else {
      // Use today as default for "validFrom"
      // @ts-expect-error TODO: Dates might not be validated properly.
      setValue("validFrom", new Date().toISOString().substring(0, 10));
    }
  }, [
    partnerOrganisation,
    resetField,
    setValue,
    partnerOrganisationsWithTheirBasesData,
    currentOrganisation?.bases,
    validFrom,
  ]);

  return (
    <Box w={["100%", "100%", "60%", "40%"]}>
      <Heading fontWeight="bold" mb={2} as="h2">
        {t("newTransferAgreement", "New Transfer Agreement")}
      </Heading>
      <form onSubmit={handleSubmit(onSubmit)}>
        <List spacing={2}>
          <ListItem>
            <SelectField
              fieldId="currentOrganisationSelectedBases"
              isMulti
              fieldLabel={t("valBases", "{{val}} Bases", { val: currentOrganisation?.name })}
              placeholder={t("pleaseSelectBases", "Please select base(s)")}
              options={sourceBasesForDropdownGroups}
              errors={errors}
              control={control}
            />
          </ListItem>
          <ListItem>
            <SelectField
              fieldId="partnerOrganisation"
              fieldLabel={t("partnerOrganisation", "Partner organisation")}
              placeholder={t("pleaseSelectAnOrganisation", "Please select an organisation")}
              options={partnerOrganisationsForDropdownGroups}
              errors={errors}
              control={control}
            />
          </ListItem>
          <ListItem>
            <SelectField
              fieldId="partnerOrganisationSelectedBases"
              fieldLabel={t("partnerBases", "Partner bases")}
              placeholder={t("allBasesDefault", "All bases (default)")}
              errors={errors}
              isMulti
              isRequired={false}
              control={control}
              options={basesOptionsForPartnerOrg}
            />
          </ListItem>
          <ListItem>
            <DateField
              fieldId="validFrom"
              fieldLabel={t("validFrom", "Valid from")}
              errors={errors}
              control={control}
              register={register}
              isRequired={false}
              maxDate="2080-01-01"
              minDate={new Date().toJSON().split("T")[0]}
            />
          </ListItem>
          <ListItem>
            <DateField
              fieldId="validUntil"
              fieldLabel={t("validUntil", "Valid until")}
              errors={errors}
              control={control}
              register={register}
              isRequired={false}
              maxDate="2080-01-01"
              minDate={validUntilMinDate}
            />
          </ListItem>
          <ListItem>
            <FormLabel htmlFor="comment">{t("comment", "Comment")}</FormLabel>
            <Box border="2px" borderRadius={0}>
              <Input border="0" borderRadius={0} type="string" {...register("comment")} />
            </Box>
          </ListItem>
        </List>

        <Stack spacing={4} mt={8}>
          <Button
            isLoading={isSubmitting}
            type="submit"
            borderRadius="0"
            w="full"
            variant="solid"
            backgroundColor="blue.500"
            color="white"
          >
            {t("linkNewPartner", "Link New Partner")}
          </Button>
          <Button
            size="md"
            type="button"
            borderRadius="0"
            w="full"
            variant="outline"
            onClick={() => navigate(`/bases/${baseId}/transfers/agreements`)}
          >
            {t("nevermind", "Nevermind")}
          </Button>
        </Stack>
      </form>
    </Box>
  );
}

export default CreateTransferAgreement;
