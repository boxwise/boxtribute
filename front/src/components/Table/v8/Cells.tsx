import { CellContext } from "@tanstack/react-table";
import { DateText } from "../Cells";

export function DateCellV8({ getValue }: CellContext<any, any>) {
  return <DateText value={getValue()} />;
}
