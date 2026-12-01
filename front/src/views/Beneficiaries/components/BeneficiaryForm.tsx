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
import { useForm, useWatch } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { useAtomValue } from "jotai";
import SelectField, { IDropdownOption } from "components/Form/SelectField";
import { selectedBaseIdAtom } from "stores/globalPreferenceStore";
import {
  BeneficiaryFormSchema,
  GENDER_OPTIONS,
  IBeneficiaryFormBase,
  IBeneficiaryFormData,
  IBeneficiaryFormInput,
  LANGUAGE_OPTIONS,
  todayAsDateString,
} from "./beneficiaryForm";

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

export interface IBeneficiaryFormProps {
  mode: "create" | "edit";
  base: IBeneficiaryFormBase;
  familyHeadOptions: IDropdownOption[];
  tagOptions: IDropdownOption[];
  initialValues: IBeneficiaryFormInput;
  /** Family heads with members must not become family members */
  hasFamilyMembers?: boolean;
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
  onSubmit,
  onSubmitAndAddAnother,
}: IBeneficiaryFormProps) {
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
  const error = (name: keyof IBeneficiaryFormInput) => errors[name]?.message?.toString();

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <Tabs>
        <TabList>
          <Tab fontWeight="bold">PROFILE</Tab>
        </TabList>
        <TabPanels>
          <TabPanel px={0}>
            <Box border="2px" borderColor="black" p={{ base: 4, md: 6 }}>
              <SimpleGrid columns={{ base: 1, md: 2 }} columnGap={6} rowGap={4}>
                <Box alignSelf="end" pb={2}>
                  <Tooltip
                    label="You must detach family members first."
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
                        Head of household
                      </Checkbox>
                    </Box>
                  </Tooltip>
                </Box>
                <SelectField
                  fieldId="familyHead"
                  fieldLabel="Family Group"
                  placeholder="Select..."
                  options={familyHeadOptions}
                  errors={errors}
                  control={control}
                  isDisabled={isHead}
                  isRequired={!isHead}
                />
                <FormField label="First name" error={error("firstName")} isRequired>
                  <Input {...inputStyle} placeholder="Type..." {...register("firstName")} />
                </FormField>
                <FormField label="Surname" error={error("lastName")} isRequired>
                  <Input {...inputStyle} placeholder="Type..." {...register("lastName")} />
                </FormField>
                <FormField label={base.groupIdentifier} error={error("groupIdentifier")} isRequired>
                  <Input {...inputStyle} placeholder="Type..." {...register("groupIdentifier")} />
                </FormField>
                <SelectField
                  fieldId="tags"
                  fieldLabel="Tags"
                  placeholder="Select..."
                  options={tagOptions}
                  errors={errors}
                  control={control}
                  isMulti
                  isRequired={false}
                />
                <SelectField
                  fieldId="gender"
                  fieldLabel="Gender"
                  placeholder="Select..."
                  options={GENDER_OPTIONS}
                  errors={errors}
                  control={control}
                  isRequired={false}
                  isClearable
                />
                <FormField label="Date of Birth" error={error("dateOfBirth")}>
                  <Input
                    {...inputStyle}
                    type="date"
                    max={todayAsDateString()}
                    {...register("dateOfBirth")}
                  />
                </FormField>
                <SelectField
                  fieldId="languages"
                  fieldLabel="Languages"
                  placeholder="Select..."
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
                      fieldLabel="Initial tokens"
                      errors={errors}
                      control={control}
                    />
                    <Text fontSize="sm" color="gray.600" mt={1}>
                      For family members, the tokens are given to the family head.
                    </Text>
                  </Box>
                )}
                {base.beneficiaryEmailEnabled && (
                  <FormField label="Email" error={error("email")}>
                    <Input {...inputStyle} placeholder="Type..." {...register("email")} />
                  </FormField>
                )}
                {base.beneficiaryPhoneEnabled && (
                  <FormField label="Phone number" error={error("phoneNumber")}>
                    <Input {...inputStyle} placeholder="Type..." {...register("phoneNumber")} />
                  </FormField>
                )}
                {base.beneficiaryCustomTextField1Enabled && (
                  <FormField
                    label={base.beneficiaryCustomTextField1Name ?? "Custom text 1"}
                    error={error("customTextField1")}
                  >
                    <Input
                      {...inputStyle}
                      placeholder="Type..."
                      {...register("customTextField1")}
                    />
                  </FormField>
                )}
                {base.beneficiaryCustomTextField2Enabled && (
                  <FormField
                    label={base.beneficiaryCustomTextField2Name ?? "Custom text 2"}
                    error={error("customTextField2")}
                  >
                    <Input
                      {...inputStyle}
                      placeholder="Type..."
                      {...register("customTextField2")}
                    />
                  </FormField>
                )}
                {base.beneficiaryCustomNumberFieldEnabled && (
                  <Box>
                    <NumberField
                      id="customNumberField"
                      fieldId="customNumberField"
                      fieldLabel={base.beneficiaryCustomNumberFieldName ?? "Custom number"}
                      errors={errors}
                      control={control}
                    />
                  </Box>
                )}
                {base.beneficiaryCustomDateFieldEnabled && (
                  <FormField
                    label={base.beneficiaryCustomDateFieldName ?? "Custom date"}
                    error={error("customDateField")}
                  >
                    <Input {...inputStyle} type="date" {...register("customDateField")} />
                  </FormField>
                )}
                <FormField label="Comments" error={error("comment")}>
                  <Textarea {...inputStyle} placeholder="Type..." {...register("comment")} />
                </FormField>
                {base.trackingRegisteredBeneficiariesEnabled && (
                  <Checkbox {...register("notRegistered")}>
                    This person is not officially registered.
                  </Checkbox>
                )}
                {base.beneficiariesAsVolunteersEnabled && (
                  <Checkbox {...register("isVolunteer")}>
                    This person is a volunteer with {base.organisationName}
                  </Checkbox>
                )}
              </SimpleGrid>
            </Box>
          </TabPanel>
        </TabPanels>
      </Tabs>

      <Stack direction={{ base: "column", md: "row" }} spacing={4} mt={8}>
        <Button
          type="submit"
          isLoading={isSubmitting}
          borderRadius={0}
          colorScheme="blue"
          bg="blue.500"
          flex={{ md: 1 }}
        >
          Save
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
            onClick={handleSubmit(onSubmitAndAddAnother)}
          >
            Save &amp; Add Another Beneficiary
          </Button>
        )}
        <Button
          type="button"
          variant="outline"
          borderRadius={0}
          flex={{ md: 1 }}
          onClick={() => navigate(`/bases/${baseId}/beneficiaries`)}
        >
          Cancel
        </Button>
      </Stack>
    </form>
  );
}

export default BeneficiaryForm;
