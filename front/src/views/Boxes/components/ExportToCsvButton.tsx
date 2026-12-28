import React, { useMemo } from "react";
import { Row } from "@tanstack/react-table";

import { BoxRow } from "./types";
import { FilterBoxInput } from "queries/types";
import { EXPORT_BOX_ROWS_TO_CSV_QUERY } from "../BoxesView";
import GenericExportToCsvButton from "components/ExportToCsvButton";

interface ExportToCsvButtonProps {
  selectedBoxes: Row<BoxRow>[];
  /** Set while select-all is active: the CSV of all matching boxes is created by the backend */
  selectAllExport?: { baseId: number; filters: FilterBoxInput };
}

const HEADERS = [
  { label: "Box Number", key: "labelIdentifier" },
  { label: "Product", key: "product" },
  { label: "Product Category", key: "productCategory" },
  { label: "Gender", key: "gender" },
  { label: "Size", key: "size" },
  { label: "Number of items", key: "numberOfItems" },
  { label: "State", key: "state" },
  { label: "Location", key: "location" },
  { label: "Tags", key: "tags" },
  { label: "Shipment ID", key: "shipmentId" },
  { label: "Comment", key: "comment" },
  { label: "Age at Export", key: "age" },
  { label: "Last Modified (UTC time)", key: "lastModified" },
  { label: "Last Modified By", key: "lastModifiedBy" },
  { label: "Created By", key: "createdBy" },
];

const ExportToCsvButton: React.FC<ExportToCsvButtonProps> = ({
  selectedBoxes,
  selectAllExport,
}) => {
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
      emptyMessage="Please select a box for export"
      errorMessage="Could not export the boxes. Please try again."
    />
  );
};

export default ExportToCsvButton;
