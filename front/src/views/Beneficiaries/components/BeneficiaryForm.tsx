import {
  Box,
  Button,
  Checkbox,
  FormControl,
  FormErrorMessage,
  FormLabel,
  Input,
  SimpleGrid,
  Stack,
  Tab,
  TabList,
  TabPanel,
  TabPanels,
  Tabs,
  Text,
  Textarea,
  Tooltip,
} from "@chakra-ui/react";
import { zodResolver } from "@hookform/resolvers/zod";
import { NumberField } from "@boxtribute/shared-components";
import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { MdWarning } from "react-icons/md";
import { useAtomValue } from "jotai";
import SelectField, { IDropdownOption } from "components/Form/SelectField";
import BalanceTab, { ITransaction } from "./BalanceTab";
import FamilyMembersTab, { IFamilyMember } from "./FamilyMembersTab";
import PrivacyDeclarationTab from "./PrivacyDeclarationTab";
import PurchasesTab from "./PurchasesTab";
import ServicesTab, { IServiceUsage } from "./ServicesTab";
import { selectedBaseIdAtom } from "stores/globalPreferenceStore";
import {
  BeneficiaryFormSchema,
  GENDER_OPTIONS,
  IBeneficiaryFormBase,
  IBeneficiaryFormData,
  IBeneficiaryFormInput,
  LANGUAGE_OPTIONS,
  todayAsDateString,
} from "./beneficiaryFormUtils";
import { useTranslation } from "react-i18next";

interface ITextFieldProps {
  label: string;
  error?: string;
  isRequired?: boolean;
  children: React.ReactNode;
}

function FormField({ label, error, isRequired = false, children }: ITextFieldProps) {
  return (
    <FormControl isInvalid={!!error} isRequired={isRequired}>
      <FormLabel>{label}</FormLabel>
      {children}
      <FormErrorMessage>{error}</FormErrorMessage>
    </FormControl>
  );
}

const inputStyle = { border: "2px", borderColor: "black", borderRadius: 0 } as const;

/** Data of an existing beneficiary that is displayed in additional tabs */
export interface IBeneficiaryFormDetails {
  beneficiaryId: string;
  /** Undefined if the beneficiary is a family head */
  familyHeadId?: string;
  onCreditGiven?: () => void;
  familyMembers: IFamilyMember[];
  balance: number;
  transactions: ITransaction[];
  serviceUsages: IServiceUsage[];
  serviceOptions: IDropdownOption[];
  onRegisterServices: (serviceIds: string[]) => void;
  isSigned: boolean;
  signature?: string | null;
  dateOfSignature?: string | null;
}

export interface IBeneficiaryFormProps {
  mode: "create" | "edit";
  base: IBeneficiaryFormBase;
  familyHeadOptions: IDropdownOption[];
  tagOptions: IDropdownOption[];
  initialValues: IBeneficiaryFormInput;
  /** Family heads with members must not become family members */
  hasFamilyMembers?: boolean;
  /** Not available when creating a beneficiary */
  details?: IBeneficiaryFormDetails;
  /** Shows the privacy declaration tab initially */
  openPrivacyTab?: boolean;
  onSubmit: (values: IBeneficiaryFormData) => Promise<void>;
  onSubmitAndAddAnother?: (values: IBeneficiaryFormData) => Promise<void>;
}

function BeneficiaryForm({
  mode,
  base,
  familyHeadOptions,
  tagOptions,
  initialValues,
  hasFamilyMembers = false,
  details,
  openPrivacyTab = false,
  onSubmit,
  onSubmitAndAddAnother,
}: IBeneficiaryFormProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const baseId = useAtomValue(selectedBaseIdAtom);
  const {
    register,
    control,
    setValue,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<IBeneficiaryFormInput, unknown, IBeneficiaryFormData>({
    resolver: zodResolver(BeneficiaryFormSchema),
    defaultValues: initialValues,
  });
  const isHead = useWatch({ control, name: "isHead" });
  const [firstName, lastName, groupIdentifier] = useWatch({
    control,
    name: ["firstName", "lastName", "groupIdentifier"],
  });
  const showsFamilyHead = mode === "edit" && isHead;
  // Errors are displayed in the profile tab
  const submit = (handler: (values: IBeneficiaryFormData) => Promise<void>) =>
    handleSubmit(handler, () => setTabIndex(0));
  const purchases = (details?.transactions ?? []).filter(
    (transaction) => !!transaction.amount && !!transaction.product,
  );
  const credits = (details?.transactions ?? []).filter(
    (transaction) => transaction.product === null,
  );
  // The privacy declaration is the last tab
  const privacyTabIndex =
    1 +
    (details?.familyMembers.length ? 1 : 0) +
    (credits.length > 0 ? 1 : 0) +
    (purchases.length > 0 ? 1 : 0) +
    (details?.serviceUsages.length ? 1 : 0);
  const [tabIndex, setTabIndex] = useState(openPrivacyTab ? privacyTabIndex : 0);
  const showsActions =
    tabIndex === 0 || (tabIndex === privacyTabIndex && !(details?.isSigned ?? false));
  const currencyName = base.freeshopCurrencyName || "Tokens";
  const error = (name: keyof IBeneficiaryFormInput) => errors[name]?.message?.toString();

  return (
    <form onSubmit={submit(onSubmit)} noValidate>
      <Tabs index={tabIndex} onChange={setTabIndex} isLazy lazyBehavior="keepMounted">
        <TabList overflowX="auto" overflowY="hidden">
          <Tab fontWeight="bold">{t("profile", "PROFILE")}</Tab>
          {!!details?.familyMembers.length && (
            <Tab fontWeight="bold">
              {t("familyMembersLength", "FAMILY MEMBERS ({{length}})", {
                length: details.familyMembers.length,
              })}
            </Tab>
          )}
          {credits.length > 0 && (
            <Tab fontWeight="bold">
              {currencyName.toUpperCase()} ({details?.balance ?? 0})
            </Tab>
          )}
          {purchases.length > 0 && (
            <Tab fontWeight="bold">
              {t("purchasesLength", "PURCHASES ({{length}})", { length: purchases.length })}
            </Tab>
          )}
          {!!details?.serviceUsages.length && (
            <Tab fontWeight="bold">
              {t("servicesLength", "SERVICES ({{length}})", {
                length: details.serviceUsages.length,
              })}
            </Tab>
          )}
          <Tab fontWeight="bold">
            {!(details?.isSigned ?? false) && <MdWarning />}
            {t("privacyDeclaration", "PRIVACY DECLARATION")}
          </Tab>
        </TabList>
        <TabPanels>
          <TabPanel px={0}>
            <Box border="2px" borderColor="black" p={{ base: 4, md: 6 }}>
              <SimpleGrid columns={{ base: 1, md: 2 }} columnGap={6} rowGap={4}>
                <Box alignSelf="end" pb={2}>
                  <Tooltip
                    label={t(
                      "youMustDetachFamilyMembersFirst",
                      "You must detach family members first.",
                    )}
                    isDisabled={!hasFamilyMembers}
                  >
                    <Box as="span" display="inline-block">
                      <Checkbox
                        isDisabled={hasFamilyMembers}
                        {...register("isHead", {
                          onChange: (event) => {
                            if (event.target.checked) setValue("familyHead", null);
                          },
                        })}
                      >
                        {t("headOfHousehold2", "Head of household")}
                      </Checkbox>
                    </Box>
                  </Tooltip>
                </Box>
                <SelectField
                  fieldId="familyHead"
                  fieldLabel={t("familyGroup", "Family Group")}
                  placeholder={
                    showsFamilyHead
                      ? `${groupIdentifier} ${firstName} ${lastName}`.trim()
                      : t("select", "Select...")
                  }
                  options={familyHeadOptions}
                  errors={errors}
                  control={control}
                  isDisabled={isHead}
                  isRequired={!isHead}
                />
                <FormField
                  label={t("firstName", "First name")}
                  error={error("firstName")}
                  isRequired
                >
                  <Input
                    {...inputStyle}
                    placeholder={t("type", "Type...")}
                    {...register("firstName")}
                  />
                </FormField>
                <FormField label={t("surname", "Surname")} error={error("lastName")} isRequired>
                  <Input
                    {...inputStyle}
                    placeholder={t("type", "Type...")}
                    {...register("lastName")}
                  />
                </FormField>
                <FormField label={base.groupIdentifier} error={error("groupIdentifier")} isRequired>
                  <Input
                    {...inputStyle}
                    placeholder={t("type", "Type...")}
                    {...register("groupIdentifier")}
                  />
                </FormField>
                <SelectField
                  fieldId="tags"
                  fieldLabel={t("tags", "Tags")}
                  placeholder={t("select", "Select...")}
                  options={tagOptions}
                  errors={errors}
                  control={control}
                  isMulti
                  isRequired={false}
                />
                <SelectField
                  fieldId="gender"
                  fieldLabel={t("gender", "Gender")}
                  placeholder={t("select", "Select...")}
                  options={GENDER_OPTIONS}
                  errors={errors}
                  control={control}
                  isRequired={false}
                  isClearable
                />
                <FormField label={t("dateOfBirth", "Date of Birth")} error={error("dateOfBirth")}>
                  <Input
                    {...inputStyle}
                    type="date"
                    max={todayAsDateString()}
                    {...register("dateOfBirth")}
                  />
                </FormField>
                <SelectField
                  fieldId="languages"
                  fieldLabel={t("languages", "Languages")}
                  placeholder={t("select", "Select...")}
                  options={LANGUAGE_OPTIONS}
                  errors={errors}
                  control={control}
                  isMulti
                  isRequired={false}
                />
                {mode === "create" && (
                  <Box>
                    <NumberField
                      id="initialCredit"
                      fieldId="initialCredit"
                      fieldLabel={t("initialTokens", "Initial tokens")}
                      errors={errors}
                      control={control}
                    />
                    <Text fontSize="sm" color="gray.600" mt={1}>
                      {t(
                        "forFamilyMembersTheTokensAreGivenToThe",
                        "For family members, the tokens are given to the family head.",
                      )}
                    </Text>
                  </Box>
                )}
                {base.beneficiaryEmailEnabled && (
                  <FormField label={t("email", "Email")} error={error("email")}>
                    <Input
                      {...inputStyle}
                      placeholder={t("type", "Type...")}
                      {...register("email")}
                    />
                  </FormField>
                )}
                {base.beneficiaryPhoneEnabled && (
                  <FormField label={t("phoneNumber", "Phone number")} error={error("phoneNumber")}>
                    <Input
                      {...inputStyle}
                      placeholder={t("type", "Type...")}
                      {...register("phoneNumber")}
                    />
                  </FormField>
                )}
                {base.beneficiaryCustomTextField1Enabled && (
                  <FormField
                    label={
                      base.beneficiaryCustomTextField1Name ?? t("customText1", "Custom text 1")
                    }
                    error={error("customTextField1")}
                  >
                    <Input
                      {...inputStyle}
                      placeholder={t("type", "Type...")}
                      {...register("customTextField1")}
                    />
                  </FormField>
                )}
                {base.beneficiaryCustomTextField2Enabled && (
                  <FormField
                    label={
                      base.beneficiaryCustomTextField2Name ?? t("customText2", "Custom text 2")
                    }
                    error={error("customTextField2")}
                  >
                    <Input
                      {...inputStyle}
                      placeholder={t("type", "Type...")}
                      {...register("customTextField2")}
                    />
                  </FormField>
                )}
                {base.beneficiaryCustomNumberFieldEnabled && (
                  <Box>
                    <NumberField
                      id="customNumberField"
                      fieldId="customNumberField"
                      fieldLabel={
                        base.beneficiaryCustomNumberFieldName ?? t("customNumber", "Custom number")
                      }
                      errors={errors}
                      control={control}
                    />
                  </Box>
                )}
                {base.beneficiaryCustomDateFieldEnabled && (
                  <FormField
                    label={base.beneficiaryCustomDateFieldName ?? t("customDate", "Custom date")}
                    error={error("customDateField")}
                  >
                    <Input {...inputStyle} type="date" {...register("customDateField")} />
                  </FormField>
                )}
                <FormField label={t("comments", "Comments")} error={error("comment")}>
                  <Textarea
                    {...inputStyle}
                    placeholder={t("type", "Type...")}
                    {...register("comment")}
                  />
                </FormField>
                {base.trackingRegisteredBeneficiariesEnabled && (
                  <Checkbox {...register("notRegistered")}>
                    {t(
                      "thisPersonIsNotOfficiallyRegistered",
                      "This person is not officially registered.",
                    )}
                  </Checkbox>
                )}
                {base.beneficiariesAsVolunteersEnabled && (
                  <Checkbox {...register("isVolunteer")}>
                    {t(
                      "thisPersonIsAVolunteerWithOrganisation",
                      "This person is a volunteer with {{organisationName}}",
                      { organisationName: base.organisationName },
                    )}
                  </Checkbox>
                )}
              </SimpleGrid>
            </Box>
          </TabPanel>
          {!!details?.familyMembers.length && (
            <TabPanel px={0}>
              <FamilyMembersTab
                baseId={baseId}
                groupIdentifierLabel={base.groupIdentifier}
                familyMembers={details.familyMembers}
              />
            </TabPanel>
          )}
          {credits.length > 0 && details && (
            <TabPanel px={0}>
              <BalanceTab
                baseId={baseId}
                recipient={{
                  id: Number(details.familyHeadId ?? details.beneficiaryId),
                  label:
                    familyHeadOptions.find((option) => option.value === details.familyHeadId)
                      ?.label ?? `${groupIdentifier} ${firstName} ${lastName}`,
                }}
                onCreditGiven={details.onCreditGiven}
                currencyName={currencyName}
                balance={details.balance}
                transactions={credits}
              />
            </TabPanel>
          )}
          {purchases.length > 0 && details && (
            <TabPanel px={0}>
              <PurchasesTab
                beneficiaryId={details.beneficiaryId}
                currencyName={currencyName}
                purchases={purchases}
              />
            </TabPanel>
          )}
          {!!details?.serviceUsages.length && (
            <TabPanel px={0}>
              <ServicesTab
                serviceOptions={details.serviceOptions}
                serviceUsages={details.serviceUsages}
                onRegisterServices={details.onRegisterServices}
              />
            </TabPanel>
          )}
          <TabPanel px={0}>
            <Controller
              control={control}
              name="signature"
              render={({ field }) => (
                <PrivacyDeclarationTab
                  organisationName={base.organisationName}
                  firstName={firstName}
                  lastName={lastName}
                  isSigned={details?.isSigned ?? false}
                  signedSignature={details?.signature}
                  dateOfSignature={details?.dateOfSignature}
                  signature={field.value ?? null}
                  onSignatureChange={field.onChange}
                />
              )}
            />
          </TabPanel>
        </TabPanels>
      </Tabs>

      {showsActions && (
        <Stack direction={{ base: "column", md: "row" }} spacing={4} mt={8}>
          <Button
            type="submit"
            isLoading={isSubmitting}
            borderRadius={0}
            colorScheme="blue"
            bg="blue.500"
            flex={{ md: 1 }}
          >
            {t("save", "Save")}
          </Button>
          {onSubmitAndAddAnother && (
            <Button
              type="button"
              isLoading={isSubmitting}
              borderRadius={0}
              colorScheme="blue"
              bg="blue.200"
              color="black"
              flex={{ md: 1 }}
              onClick={submit(onSubmitAndAddAnother)}
            >
              {t("saveAddAnotherBeneficiary", "Save & Add Another Beneficiary")}
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            borderRadius={0}
            flex={{ md: 1 }}
            onClick={() => navigate(`/bases/${baseId}/beneficiaries`)}
          >
            {t("cancel", "Cancel")}
          </Button>
        </Stack>
      )}
    </form>
  );
}

export default BeneficiaryForm;
