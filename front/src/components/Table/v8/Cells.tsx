import { CellContext } from "@tanstack/react-table";
import { DateText, ProductNameWithSPCheckmark } from "../Cells";

export function DateCellV8({ getValue }: CellContext<any, any>) {
  return <DateText value={getValue()} />;
}

export function ProductWithSPCheckmarkCellV8({ getValue, row }: CellContext<any, any>) {
  return (
    <ProductNameWithSPCheckmark
      name={getValue()}
      isPartOfStandard={Boolean(row.original.isStandard || row.original.containsStandardProduct)}
    />
  );
}
