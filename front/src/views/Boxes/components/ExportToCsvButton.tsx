import React, { useMemo } from "react";
import { Row } from "@tanstack/react-table";

import { BoxRow } from "./types";
import { FilterBoxInput } from "queries/types";
import { EXPORT_BOX_ROWS_TO_CSV_QUERY } from "../BoxesView";
import GenericExportToCsvButton from "components/ExportToCsvButton";
import { useTranslation } from "react-i18next";
import i18next from "@boxtribute/shared-components/utils/i18n";

interface ExportToCsvButtonProps {
  selectedBoxes: Row<BoxRow>[];
  /** Set while select-all is active: the CSV of all matching boxes is created by the backend */
  selectAllExport?: { baseId: number; filters: FilterBoxInput };
}

const HEADERS = [
  {
    get label() {
      return i18next.t("boxNumber", "Box Number");
    },
    key: "labelIdentifier",
  },
  {
    get label() {
      return i18next.t("product", "Product");
    },
    key: "product",
  },
  {
    get label() {
      return i18next.t("productCategory2", "Product Category");
    },
    key: "productCategory",
  },
  {
    get label() {
      return i18next.t("gender", "Gender");
    },
    key: "gender",
  },
  {
    get label() {
      return i18next.t("size", "Size");
    },
    key: "size",
  },
  {
    get label() {
      return i18next.t("numberOfItems", "Number of items");
    },
    key: "numberOfItems",
  },
  {
    get label() {
      return i18next.t("state", "State");
    },
    key: "state",
  },
  {
    get label() {
      return i18next.t("location", "Location");
    },
    key: "location",
  },
  {
    get label() {
      return i18next.t("tags", "Tags");
    },
    key: "tags",
  },
  {
    get label() {
      return i18next.t("shipmentId", "Shipment ID");
    },
    key: "shipmentId",
  },
  {
    get label() {
      return i18next.t("comment", "Comment");
    },
    key: "comment",
  },
  {
    get label() {
      return i18next.t("ageAtExport", "Age at Export");
    },
    key: "age",
  },
  {
    get label() {
      return i18next.t("lastModifiedUtcTime", "Last Modified (UTC time)");
    },
    key: "lastModified",
  },
  {
    get label() {
      return i18next.t("lastModifiedBy", "Last Modified By");
    },
    key: "lastModifiedBy",
  },
  {
    get label() {
      return i18next.t("createdBy", "Created By");
    },
    key: "createdBy",
  },
];

const ExportToCsvButton: React.FC<ExportToCsvButtonProps> = ({
  selectedBoxes,
  selectAllExport,
}) => {
  const { t } = useTranslation();
  const filename = `Stock_${new Date().toJSON().slice(0, 10)}_${new Date().valueOf()}`;

  const data = useMemo(
    () =>
      selectedBoxes.map(({ original: box }) => ({
        labelIdentifier: box.labelIdentifier,
        product: box.productName,
        productCategory: box.productCategoryName,
        gender: box.productGender,
        size: box.sizeName,
        numberOfItems: box.numberOfItems,
        state: box.state,
        location: box.locationName,
        tags: box.tags.map((tag) => tag.name),
        shipmentId: box.shipmentId,
        comment: box.comment,
        age: box.age,
        lastModified: box.lastModified?.toISOString().replace("Z", "+00:00") ?? "",
        lastModifiedBy: box.lastModifiedBy,
        createdBy: box.createdBy,
      })),
    [selectedBoxes],
  );

  return (
    <GenericExportToCsvButton
      data={data}
      headers={HEADERS}
      filename={filename}
      serverSideExport={
        selectAllExport && {
          query: EXPORT_BOX_ROWS_TO_CSV_QUERY,
          variables: selectAllExport,
          field: "exportBoxRowsToCsv",
        }
      }
      emptyMessage={t("pleaseSelectABoxForExport", "Please select a box for export")}
      errorMessage={t(
        "couldNotExportTheBoxesPleaseTryAgain",
        "Could not export the boxes. Please try again.",
      )}
    />
  );
};

export default ExportToCsvButton;
