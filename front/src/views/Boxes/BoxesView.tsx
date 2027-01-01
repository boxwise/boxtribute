import { useMemo } from "react";
import { useAuthorization } from "hooks/useAuthorization";
import { useSuspenseQuery } from "@apollo/client";
import { graphql } from "../../../../graphql/graphql";
import {
  locationToDropdownOptionTransformer,
  shipmentToDropdownOptionTransformer,
  tagToDropdownOptionsTransformer,
} from "utils/transformers";
import { ColumnDef } from "@tanstack/react-table";
import { useTableConfig } from "hooks/useTableConfig";
import {
  PRODUCT_BASIC_FIELDS_FRAGMENT,
  SIZE_BASIC_FIELDS_FRAGMENT,
} from "../../../../graphql/fragments";
import { BASE_ORG_FIELDS_FRAGMENT, TAG_BASIC_FIELDS_FRAGMENT } from "queries/fragments";
import { BoxRow } from "./components/types";
import { DaysCell, StateCell, TagsCell, QrCodeCell } from "./components/TableCells";
import {
  categoriesToFilterOptions,
  genderFilterOptions,
  productsToFilterOptions,
  sizesToFilterOptions,
} from "./components/transformers";
import {
  Heading,
  Popover,
  PopoverTrigger,
  PopoverContent,
  PopoverBody,
  HStack,
  PopoverAnchor,
  useBoolean,
  Box,
} from "@chakra-ui/react";
import { FaInfoCircle } from "react-icons/fa";
import { useAtomValue } from "jotai";
import { selectedBaseIdAtom } from "stores/globalPreferenceStore";
import { DateCell, ProductWithSPCheckmarkCell } from "components/Table/Cells";
import BoxesTable from "./components/BoxesTable";
import { formatWeight, formatMonetaryValue } from "utils/helpers";
import { useBoxesViewUrlState } from "./hooks/useBoxesViewUrlState";
import { useTranslation, Trans } from "react-i18next";

export const BOXES_QUERY_ELEMENT_FIELD_FRAGMENT = graphql(
  `
    fragment BoxesQueryElementField on Box @_unmask {
      id
      labelIdentifier
      product {
        type
        ...ProductBasicFields
      }
      numberOfItems
      size {
        ...SizeBasicFields
      }
      weight
      monetaryValue
      weightDisplayUnit {
        symbol
      }
      state
      location {
        id
        name
        base {
          monetaryCurrencyCode
        }
      }
      tags {
        ...TagBasicFields
      }
      shipmentDetail {
        id
        shipment {
          id
          labelIdentifier
        }
      }
      qrCode {
        code
      }
      comment
      createdOn
      lastModifiedOn
      deletedOn
      createdBy {
        id
        name
      }
      lastModifiedBy {
        id
        name
      }
    }
  `,
  [PRODUCT_BASIC_FIELDS_FRAGMENT, SIZE_BASIC_FIELDS_FRAGMENT, TAG_BASIC_FIELDS_FRAGMENT],
);

export const BOX_ROW_FIELDS_FRAGMENT = graphql(`
  fragment BoxRowFields on BoxRow @_unmask {
    id
    labelIdentifier
    numberOfItems
    comment
    weight
    monetaryValue
    weightUnitSymbol
    createdOn
    age
    lastModifiedOn
    createdByName
    lastModifiedByName
    state
    productName
    productGender
    containsStandardProduct
    productCategoryName
    sizeName
    locationName
    shipmentId
    hasQrCode
    tagIds
  }
`);

export const EXPORT_BOX_ROWS_TO_CSV_QUERY = graphql(`
  query ExportBoxRowsToCsv($baseId: Int!, $filters: FilterBoxInput) {
    exportBoxRowsToCsv(baseId: $baseId, filters: $filters)
  }
`);

export const BOXES_FOR_BOXESVIEW_QUERY = graphql(
  `
    query BoxesForBoxesView($baseId: Int!, $options: BoxRowOptions) {
      boxRows(baseId: $baseId, options: $options) {
        page {
          ...BoxRowFields
        }
        totalNumberOfBoxes
        totalNumberOfItems
        totalWeight
        totalMonetaryValue
      }
    }
  `,
  [BOX_ROW_FIELDS_FRAGMENT],
);

export const ACTION_OPTIONS_FOR_BOXESVIEW_QUERY = graphql(
  `
    query ActionOptionsForBoxesView($baseId: ID!) {
      base(id: $baseId) {
        id
        monetaryCurrencyCode
        locations {
          id
          seq
          name
          ... on ClassicLocation {
            defaultBoxState
          }
        }
        tags(resourceType: Box) {
          ...TagBasicFields
        }
        products {
          ...ProductBasicFields
        }
      }
      sizes {
        ...SizeBasicFields
      }
      productCategories {
        id
        name
      }
      shipments(states: [Preparing]) {
        id
        labelIdentifier
        state
        sourceBase {
          ...BaseOrgFields
        }
        targetBase {
          ...BaseOrgFields
        }
      }
    }
  `,
  [
    BASE_ORG_FIELDS_FRAGMENT,
    TAG_BASIC_FIELDS_FRAGMENT,
    PRODUCT_BASIC_FIELDS_FRAGMENT,
    SIZE_BASIC_FIELDS_FRAGMENT,
  ],
);

function Boxes() {
  const { t } = useTranslation();
  const authorize = useAuthorization();
  const showWeightAndValue = authorize({ minBeta: 7 });
  const baseId = useAtomValue(selectedBaseIdAtom);
  const [isPopoverOpen, setIsPopoverOpen] = useBoolean();
  const tableConfigKey = `bases/${baseId}/boxes`;

  // Filters, sorting and page are derived from the URL
  const urlState = useBoxesViewUrlState(baseId);

  const defaultHiddenColumns = useMemo(() => {
    const start = [
      // Only needed for the CSV export, never selectable by the user
      "shipmentId",
      "qrLabel",
      "gender",
      "size",
      "comment",
      "age",
      "lastModified",
      "lastModifiedBy",
      "createdBy",
      "productCategory",
      ...(showWeightAndValue ? ["weight", "monetaryValue"] : []),
    ];

    // Columns of active filters are shown
    const filterIds = urlState.filters.map(({ id }) => id);
    return start.filter((colId) => !filterIds.includes(colId));
  }, [urlState.filters, showWeightAndValue]);

  // Only the hidden columns are kept here (in memory); the rest of the table state is in the URL.
  const tableConfig = useTableConfig({
    tableConfigKey,
    defaultTableConfig: {
      hiddenColumns: defaultHiddenColumns,
    },
  });

  // fetch options for actions on boxes and the filter options causing the suspense.
  const { data: actionOptionsData } = useSuspenseQuery(ACTION_OPTIONS_FOR_BOXESVIEW_QUERY, {
    variables: {
      baseId,
    },
  });

  const availableColumns: ColumnDef<BoxRow, any>[] = useMemo(
    () => [
      {
        header: "QR label",
        accessorKey: "hasQrCode",
        id: "qrLabel",
        cell: QrCodeCell,
        enableSorting: false,
      },
      {
        header: "Box #",
        accessorKey: "labelIdentifier",
        id: "labelIdentifier",
      },
      {
        header: "Product",
        accessorKey: "productName",
        id: "product",
        cell: ProductWithSPCheckmarkCell,
      },
      {
        header: "Product Category",
        accessorKey: "productCategoryName",
        id: "productCategory",
      },
      {
        header: "Gender",
        accessorKey: "productGender",
        id: "gender",
      },
      {
        header: "Size",
        accessorKey: "sizeName",
        id: "size",
      },
      {
        header: "Items",
        accessorKey: "numberOfItems",
        id: "numberOfItems",
      },
      ...(showWeightAndValue
        ? [
            {
              header: "Weight",
              accessorKey: "weight",
              id: "weight",
              cell: ({ getValue, row }) => formatWeight(getValue(), row.original.weightUnitSymbol),
            },
            {
              header: "Value",
              accessorKey: "monetaryValue",
              id: "monetaryValue",
              cell: ({ getValue, row }) => formatMonetaryValue(getValue(), row.original.currency),
            },
          ]
        : []),
      {
        header: "Status",
        accessorKey: "state",
        id: "state",
        cell: StateCell,
      },
      {
        header: "Location",
        accessorKey: "locationName",
        id: "location",
      },
      {
        header: "Tags",
        accessorKey: "tags",
        id: "tags",
        cell: TagsCell,
        enableSorting: false,
      },
      {
        header: "Comments",
        accessorKey: "comment",
        id: "comment",
      },
      {
        header: () => (
          <Popover
            isOpen={isPopoverOpen}
            onOpen={setIsPopoverOpen.on}
            onClose={setIsPopoverOpen.off}
            closeOnBlur={true}
            isLazy
            lazyBehavior="keepMounted"
          >
            <HStack>
              <PopoverAnchor>
                <div>{t("age", "Age")}</div>
              </PopoverAnchor>
              <PopoverTrigger>
                <Box>
                  <FaInfoCircle height={8} width={8} />
                </Box>
              </PopoverTrigger>
            </HStack>
            <PopoverContent minW={{ base: "100%", lg: "max-content", sm: "max-content" }}>
              <PopoverBody>
                <Trans i18nKey="howOldTheBoxIsFromTheTimeitWasFirst">
                  How old the box is from the time
                  <br />
                  it was first created in Boxtribute.
                </Trans>
              </PopoverBody>
            </PopoverContent>
          </Popover>
        ),
        accessorKey: "age",
        id: "age",
        cell: DaysCell,
      },
      {
        header: t("lastModifiedOn", "Last Modified On"),
        accessorKey: "lastModified",
        id: "lastModified",
        cell: DateCell,
      },
      {
        header: t("lastModifiedBy", "Last Modified By"),
        accessorKey: "lastModifiedBy",
        id: "lastModifiedBy",
        enableSorting: false,
      },
      {
        header: "Created By",
        accessorKey: "createdBy",
        id: "createdBy",
        enableSorting: false,
      },
      {
        header: "Shipment ID",
        accessorKey: "shipmentId",
        id: "shipmentId",
        enableSorting: false,
      },
    ],
    [isPopoverOpen, setIsPopoverOpen.off, setIsPopoverOpen.on, showWeightAndValue, t],
  );

  const base = actionOptionsData.base;
  const productOptions = useMemo(() => productsToFilterOptions(base?.products), [base?.products]);
  const categoryOptions = useMemo(
    () => categoriesToFilterOptions(actionOptionsData.productCategories),
    [actionOptionsData.productCategories],
  );
  const sizeOptions = useMemo(
    () => sizesToFilterOptions(actionOptionsData.sizes),
    [actionOptionsData.sizes],
  );
  const genderOptions = useMemo(() => genderFilterOptions(), []);
  const locationOptions = useMemo(
    () => locationToDropdownOptionTransformer(base?.locations ?? []),
    [base?.locations],
  );
  const tagOptions = useMemo(() => tagToDropdownOptionsTransformer(base?.tags ?? []), [base?.tags]);
  const shipmentOptions = useMemo(
    () => shipmentToDropdownOptionTransformer(actionOptionsData.shipments, baseId),
    [actionOptionsData.shipments, baseId],
  );

  return (
    <>
      <Heading fontWeight="bold" mb={4} as="h2">
        {t("manageBoxes", "Manage Boxes")}
      </Heading>
      <BoxesTable
        baseId={baseId}
        urlState={urlState}
        tableConfig={tableConfig}
        actionOptionsData={actionOptionsData}
        columns={availableColumns}
        shipmentOptions={shipmentOptions}
        locationOptions={locationOptions}
        tagOptions={tagOptions}
        productOptions={productOptions}
        categoryOptions={categoryOptions}
        genderOptions={genderOptions}
        sizeOptions={sizeOptions}
      />
    </>
  );
}

export default Boxes;
