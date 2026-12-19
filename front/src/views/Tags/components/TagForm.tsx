import {
  Box,
  Button,
  FormControl,
  FormErrorMessage,
  FormLabel,
  HStack,
  Input,
  Textarea,
  Stack,
  Text,
  VStack,
} from "@chakra-ui/react";
import { zodResolver } from "@hookform/resolvers/zod";
import SelectField from "components/Form/SelectField";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { z } from "zod";
import { ColorField } from "@boxtribute/shared-components/form/ColorField";
import { ICreateTagFormOutput } from "../CreateTag/CreateTagView";
import { useTranslation, Trans } from "react-i18next";
import i18next from "@boxtribute/shared-components/utils/i18n";

export const nameErrorText = "Please select a name.";
export const colorErrorText = "Please select a valid color.";
export const applicationErrorText = "Please select what this tag applies to.";

export const TAG_APPLICATION_OPTIONS = ["All", "Beneficiary", "Box"] as const;
export type TagApplicationOption = (typeof TAG_APPLICATION_OPTIONS)[number];

export const TagSchema = z.object({
  name: z
    .string()
    .trim()
    .refine((name) => !!name, {
      error: nameErrorText,
    }),
  color: z
    .string()
    .trim()
    .refine((color) => !!color, {
      error: colorErrorText,
    })
    .refine((color) => /^#(?:[0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/.test(color), {
      error: colorErrorText,
    }),
  // see https://github.com/colinhacks/zod?tab=readme-ov-file#validating-during-transform
  application: z
    .object(
      { value: z.enum(TAG_APPLICATION_OPTIONS), label: z.string() },
      {
        error: (issue) => (issue.input === undefined ? applicationErrorText : undefined),
      },
    )
    .transform((selectedOption) => {
      return selectedOption.value;
    }),
  description: z
    .string()
    .optional()
    .transform((value) => (value === "" ? undefined : value)),
});

export const SingleSelectOptionSchema = z.object({
  label: z.string(),
  value: z.string(),
});

export type ITagFormProps = {
  isLoading: boolean;
  onSubmit: (args: ICreateTagFormOutput) => void;
  defaultValues?: ICreateTagFormOutput;
};

const applicationOptions: z.infer<typeof SingleSelectOptionSchema>[] = [
  {
    value: TAG_APPLICATION_OPTIONS[0],
    get label() {
      return i18next.t("boxesBeneficiaries", "Boxes + Beneficiaries");
    },
  },
  {
    value: TAG_APPLICATION_OPTIONS[1],
    get label() {
      return i18next.t("beneficiaries", "Beneficiaries");
    },
  },
  {
    value: TAG_APPLICATION_OPTIONS[2],
    get label() {
      return i18next.t("boxes", "Boxes");
    },
  },
];

export const getLabelForApplicationValue = (value: TagApplicationOption) => {
  const option = applicationOptions.find((option) => option.value === value);
  return option ? option.label : value;
};

const generateRandomColor = () => {
  const letters = "0123456789ABCDEF";
  let color = "#";
  for (let i = 0; i < 6; i++) {
    color += letters[Math.floor(Math.random() * 16)];
  }
  return color;
};

export function TagForm({ isLoading, onSubmit, defaultValues }: ITagFormProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const {
    handleSubmit,
    control,
    register,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(TagSchema),
    defaultValues: defaultValues
      ? {
          application: {
            label: getLabelForApplicationValue(defaultValues.application),
            value: defaultValues.application,
          },
          color: defaultValues.color || generateRandomColor(),
          description: defaultValues.description,
          name: defaultValues.name,
        }
      : {
          color: generateRandomColor(),
        },
  });

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <Box border="2px" mb={4} p={2}>
        <HStack borderBottom="2px" pb={2} px={2}>
          <Text fontWeight="bold" fontSize="md">
            {t("tagDetails", "TAG DETAILS")}
          </Text>
        </HStack>
        <VStack spacing={4} p={2} mt={2}>
          <FormControl isInvalid={!!errors.name}>
            <FormLabel htmlFor="name">
              <Trans i18nKey="name">
                Name{" "}
                <Text as="span" color="red.500">
                  *
                </Text>
              </Trans>
            </FormLabel>
            <Input
              borderColor="black"
              border="2px"
              borderRadius={0}
              _focus={{ borderColor: "blue.500" }}
              _hover={{ borderColor: "gray.300" }}
              placeholder={t("pleaseEnterATagName", "Please enter a tag name.")}
              type="text"
              {...register("name")}
            />
            {!!errors.name && <FormErrorMessage>{errors.name.message}</FormErrorMessage>}
          </FormControl>
          <SelectField
            fieldId="application"
            fieldLabel={t("applyTo", "Apply To")}
            placeholder={t("pleaseSelectAnApplication", "Please select an application.")}
            options={applicationOptions}
            errors={errors}
            control={control}
            helperText={
              defaultValues
                ? t(
                    "switchingThisWillUnassignTagsFromItemsIt",
                    "Switching this will unassign tags from items it does not apply to.",
                  )
                : undefined
            }
          />
          <ColorField
            fieldId="color"
            fieldLabel={t("color", "Color")}
            errors={errors}
            control={control}
            register={register}
          />
          <FormControl>
            <FormLabel htmlFor="description">{t("description", "Description")}</FormLabel>
            <Textarea
              id="description"
              borderColor="black"
              border="2px"
              borderRadius={0}
              _focus={{ borderColor: "blue.500" }}
              _hover={{ borderColor: "gray.300" }}
              size="md"
              {...register("description")}
            />
          </FormControl>
        </VStack>
      </Box>
      <Stack spacing={2} my={4}>
        <Button isLoading={isLoading} disabled={isLoading} type="submit" w="full" variant="submit">
          {t("saveTag", "Save Tag")}
        </Button>
        <Button size="md" type="button" w="full" variant="outline" onClick={() => navigate("..")}>
          {t("nevermind", "Nevermind")}
        </Button>
      </Stack>
    </form>
  );
}
