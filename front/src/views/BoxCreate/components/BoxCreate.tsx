import {
  Box,
  Button,
  FormLabel,
  Heading,
  HStack,
  Input,
  List,
  ListItem,
  Stack,
  Text,
} from "@chakra-ui/react";

import { useEffect, useRef, useMemo } from "react";
import { SubmitHandler, useForm, useWatch } from "react-hook-form";
import { useNavigate, useParams } from "react-router-dom";
import { useAtomValue } from "jotai";

import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { groupBy } from "lodash";
import SelectField, { IDropdownOption } from "components/Form/SelectField";
import { ProductGender } from "../../../../../graphql/types";
import { selectedBaseIdAtom } from "stores/globalPreferenceStore";
import { NumberField } from "@boxtribute/shared-components";
import { useAuthorization } from "hooks/useAuthorization";
import { currencySymbol } from "utils/currencySymbol";
import { useTranslation } from "react-i18next";
import i18next from "@boxtribute/shared-components/utils/i18n";

export interface ICategoryData {
  name: string;
}

export interface ISizeData {
  id: string;
  label: string;
}

export interface ISizeRangeData {
  label?: string;
  sizes: ISizeData[];
}

export interface IProductWithSizeRangeData {
  id: string;
  name: string;
  gender?: ProductGender | undefined | null;
  category: ICategoryData;
  sizeRange: ISizeRangeData;
}

interface ILocationData {
  id: string;
  name: string;
  seq?: number | null | undefined;
}

const singleSelectOptionShape = {
  label: z.string(),
  value: z.string(),
  __isNew__: z.boolean().optional(),
};

const optionalNonNegativeNumber = z.preprocess(
  (value) => {
    if (value === "" || value == null) return undefined;
    if (typeof value === "string") return Number(value);
    return value;
  },
  z
    .number({ error: "Please enter a valid number (decimal separator: .)" })
    .nonnegative()
    .optional(),
);

export const CreateBoxFormDataSchema = z.object({
  productId: z.object(singleSelectOptionShape, {
    error: (iss) =>
      iss.input === undefined
        ? i18next.t("pleaseSelectAProduct", "Please select a product")
        : i18next.t("invalidInput", "Invalid input."),
  }),
  sizeId: z.object(singleSelectOptionShape, {
    error: (iss) =>
      iss.input === undefined
        ? i18next.t("pleaseSelectASize", "Please select a size")
        : i18next.t("invalidInput", "Invalid input."),
  }),
  numberOfItems: z.number({ error: "Please enter a number of items" }).int().nonnegative(),
  locationId: z.object(singleSelectOptionShape, {
    error: (iss) =>
      iss.input === undefined
        ? i18next.t("pleaseSelectALocation", "Please select a location")
        : i18next.t("invalidInput", "Invalid input."),
  }),
  tags: z.object(singleSelectOptionShape).array().optional(),
  comment: z.string().optional(),
  weight: optionalNonNegativeNumber,
  monetaryValue: optionalNonNegativeNumber,
});

export type ICreateBoxFormData = z.infer<typeof CreateBoxFormDataSchema>;

export interface IBoxCreateProps {
  productAndSizesData: IProductWithSizeRangeData[];
  allLocations: ILocationData[];
  allTags: IDropdownOption[] | null | undefined;
  currency?: string | null;
  disableSubmission?: boolean;
  initialValues?: {
    productId?: { label: string; value: string };
    sizeId?: { label: string; value: string };
    locationId?: { label: string; value: string };
    tags?: { label: string; value: string }[];
    numberOfItems?: number;
  };
  onSubmitBoxCreateForm: (boxFormValues: ICreateBoxFormData) => void;
  onSubmitBoxCreateFormAndCreateAnother?: (boxFormValues: ICreateBoxFormData) => void;
}

export function BoxCreate({
  productAndSizesData,
  allLocations,
  allTags,
  currency,
  initialValues,
  onSubmitBoxCreateForm,
  onSubmitBoxCreateFormAndCreateAnother,
  disableSubmission,
}: IBoxCreateProps) {
  const { t } = useTranslation();
  const authorize = useAuthorization();
  const showWeightAndValue = authorize({ minBeta: 7 });
  const productsGroupedByCategory: Record<string, IProductWithSizeRangeData[]> = groupBy(
    productAndSizesData,
    (product) => product.category.name,
  );

  const productsForDropdownGroups = Object.keys(productsGroupedByCategory)
    .map((key) => {
      const productsForCurrentGroup = productsGroupedByCategory[key];
      return {
        label: key,
        options: productsForCurrentGroup
          .map((product) => ({
            value: product.id,
            label: `${`${product.name}`}${product.gender !== "none" ? ` (${product.gender})` : ""}`,
          }))
          .sort((a, b) => a.label.localeCompare(b.label)),
      };
    })
    .sort((a, b) => a.label.localeCompare(b.label));

  const locationsForDropdownGroups = allLocations.map((location) => ({
    label: location.name,
    value: location.id,
  }));

  const tagsForDropdownGroups: Array<IDropdownOption> | undefined = allTags?.map((tag) => ({
    label: tag.label,
    value: tag.value,
    color: tag.color,
  }));

  const onSubmit: SubmitHandler<ICreateBoxFormData> = (data) => onSubmitBoxCreateForm(data);

  const onSubmitAndCreateAnother = (data: ICreateBoxFormData) => {
    if (onSubmitBoxCreateFormAndCreateAnother) {
      onSubmitBoxCreateFormAndCreateAnother(data);
    }
  };

  const navigate = useNavigate();
  const baseId = useAtomValue(selectedBaseIdAtom);
  const qrCode = useParams<{ qrCode: string }>().qrCode!;
  const urlSuffix = qrCode ? "qrreader" : "boxes";

  const {
    handleSubmit,
    control,
    register,
    resetField,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(CreateBoxFormDataSchema),
    defaultValues: {
      productId: initialValues?.productId,
      sizeId: initialValues?.sizeId,
      locationId: initialValues?.locationId,
      tags: initialValues?.tags,
      numberOfItems: initialValues?.numberOfItems,
    },
  });

  const productId = useWatch({ control, name: "productId" });

  // When there is a cached sizeId, we must not reset it on the very first render
  // (triggered by the default productId).  After the first product change the
  // normal reset behaviour is restored.
  const preserveInitialSizeId = useRef(initialValues?.sizeId != null);

  const productAndSizeDataForCurrentProduct = useMemo(() => {
    if (productId != null) {
      return productAndSizesData.find((p) => p.id === productId.value);
    } else {
      return;
    }
  }, [productAndSizesData, productId]);

  const sizesOptionsForCurrentProduct = useMemo(() => {
    return (
      // The BE returns the sizes appropriately sorted
      productAndSizeDataForCurrentProduct?.sizeRange?.sizes?.map((s) => ({
        label: s.label,
        value: s.id,
      })) || []
    );
  }, [productAndSizeDataForCurrentProduct?.sizeRange?.sizes]);

  useEffect(() => {
    if (preserveInitialSizeId.current) {
      // Keep the cached sizeId intact on the initial load; from now on
      // changing the product will trigger a normal reset.
      preserveInitialSizeId.current = false;
      return;
    }

    resetField("sizeId");
    // Put a default value for sizeId when there's only one option
    if (productAndSizeDataForCurrentProduct?.sizeRange?.sizes?.length === 1) {
      setValue("sizeId", {
        label: productAndSizeDataForCurrentProduct?.sizeRange?.sizes[0].label,
        value: productAndSizeDataForCurrentProduct?.sizeRange?.sizes[0].id,
      });
    }
  }, [
    productAndSizeDataForCurrentProduct?.sizeRange?.sizes,
    productAndSizesData,
    resetField,
    setValue,
  ]);

  return (
    <Box w={["100%", "100%", "60%", "40%"]}>
      <Heading fontWeight="bold" mb={4} as="h2">
        {t("createNewBox", "Create New Box")}
      </Heading>
      <form onSubmit={handleSubmit(onSubmit)}>
        <List spacing={2}>
          <ListItem>
            <SelectField
              fieldId="productId"
              fieldLabel={t("product", "Product")}
              placeholder={t("pleaseSelectAProduct", "Please select a product")}
              options={productsForDropdownGroups}
              errors={errors}
              control={control}
            />
          </ListItem>
          <ListItem>
            <SelectField
              fieldId="sizeId"
              fieldLabel={t("size", "Size")}
              placeholder={t("pleaseSelectASize", "Please select a size")}
              options={sizesOptionsForCurrentProduct}
              errors={errors}
              control={control}
            />
          </ListItem>
          <ListItem>
            <NumberField
              fieldId="numberOfItems"
              fieldLabel={t("numberOfItems2", "Number Of Items")}
              errors={errors}
              control={control}
            />
          </ListItem>
          <ListItem>
            <SelectField
              fieldId="locationId"
              fieldLabel={t("location", "Location")}
              placeholder={t("pleaseSelectALocation", "Please select a location")}
              options={locationsForDropdownGroups}
              errors={errors}
              control={control}
            />
          </ListItem>
          {showWeightAndValue && (
            <>
              <ListItem>
                <HStack align="end">
                  <Box flex="1">
                    <NumberField
                      fieldId="weight"
                      fieldLabel={t("weight", "Weight")}
                      errors={errors}
                      control={control}
                      precision={2}
                      step={0.1}
                    />
                  </Box>
                  <Text mb={2}>{t("kg", "kg")}</Text>
                </HStack>
              </ListItem>
              <ListItem>
                <HStack align="end">
                  <Box flex="1">
                    <NumberField
                      fieldId="monetaryValue"
                      fieldLabel={t("value2", "Value")}
                      errors={errors}
                      control={control}
                    />
                  </Box>
                  <Text mb={2}>{currencySymbol(currency)}</Text>
                </HStack>
              </ListItem>
            </>
          )}
          <ListItem>
            <SelectField
              fieldId="tags"
              fieldLabel={t("tags", "Tags")}
              placeholder={t("tags", "Tags")}
              options={tagsForDropdownGroups}
              errors={errors}
              isMulti
              isRequired={false}
              control={control}
              creatable
              helperText={t(
                "newTagsCanBeCreatedByTypingTheNameAnd",
                "New Tags can be created by typing the name and pressing Enter",
              )}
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
            isDisabled={disableSubmission}
            colorScheme="blue"
            bg="blue.500"
          >
            {t("save", "Save")}
          </Button>
          {onSubmitBoxCreateFormAndCreateAnother && !qrCode && (
            <Button
              isLoading={isSubmitting}
              type="button"
              borderRadius="0"
              w="full"
              isDisabled={disableSubmission}
              colorScheme="blue"
              bg="blue.200"
              color="black"
              onClick={handleSubmit(onSubmitAndCreateAnother)}
            >
              {t("saveCreateAnotherBox", "Save & Create Another Box")}
            </Button>
          )}
          <Button
            size="md"
            type="button"
            borderRadius="0"
            w="full"
            variant="outline"
            onClick={() => navigate(`/bases/${baseId}/${urlSuffix}`)}
          >
            {t("nevermind", "Nevermind")}
          </Button>
        </Stack>
      </form>
    </Box>
  );
}
